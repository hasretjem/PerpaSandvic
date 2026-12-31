import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SAHNE_G, sandvicDiz } from '../sandvic';
import { cizerYap } from '../sandvicCiz';

// Yandan kesit sandviç: seçilen malzeme yukarıdan düşüp kendi sırasındaki yerine oturur, çıkarılınca kalkar.
// Seçerken katlar açık durur; kapali (sepete eklenirken) olunca sıkıca kapanır. Sahneye sığacak kadar küçülür.
// Bütün katlar tek tuvale (canvas) çizilir: ayrı ayrı 60 görsel, zayıf telefonda ekran belleğini doldurup sayfanın
// parçalarını anlık boş bırakıyordu (Hasret, 24 Aralık).
// Sayfadaki --p (0 → 1, malzeme listesi kaydırıldıkça) arttıkça sahne üstten kısalır: sandviç aynı boyda kalır,
// sandviçin üstündeki boşluk kapanır, sandviç bütün görünür kalır.
export default function SandvicYigin({ ekmek, secim, kapali }) {
  const kutuRef = useRef(null);
  const tuvalRef = useRef(null);
  const cizerRef = useRef(null);
  const [kutu, setKutu] = useState({ w: 0, h: 0 });
  // Genişlik ölçülür; yükseklik ekrandan hesaplanır (sahne kaydırınca kısaldığı için ölçülen değer kullanılmaz)
  useLayoutEffect(() => {
    const el = kutuRef.current;
    if (!el) return undefined;
    const olc = () => {
      const w = el.clientWidth;
      const h = Math.round(Math.min(240, Math.max(150, window.innerHeight * 0.25)));
      setKutu((k) => (k.w === w && k.h === h ? k : { w, h }));
    };
    olc();
    const ro = new ResizeObserver(olc);
    ro.observe(el);
    window.addEventListener('resize', olc);
    return () => { ro.disconnect(); window.removeEventListener('resize', olc); };
  }, []);

  const acik = useMemo(() => sandvicDiz(ekmek, secim, 'acik'), [ekmek, secim]);
  const siki = useMemo(() => sandvicDiz(ekmek, secim, 'siki'), [ekmek, secim]);
  const dizim = kapali ? siki : acik;

  // Ölçek açık dizime göre: kapanırken sandviç büyümez, yerinde sıkışır
  const yuk = Math.max(acik.yukseklik, 420);
  const olcek = kutu.w && kutu.h ? Math.min((kutu.w * 0.94) / SAHNE_G, (kutu.h - 14) / yuk, 0.62) : 0;
  // Kaydırınca yalnız sandviçin üstündeki boşluk gizlenir; üst ekmek hep tam görünür (Hasret, 21 Aralık: "daha az kaysın")
  const ustBos = kutu.h - 10 - dizim.yukseklik * olcek;
  const gizle = olcek ? Math.max(0, Math.min(kutu.h - 70, ustBos - 6)) : 0;

  // Sayfa da bilsin: liste, üst alan kısaldıkça aynı miktarda boşluk bırakır
  useLayoutEffect(() => { kutuRef.current?.closest('.yap-sayfa')?.style.setProperty('--gizle', `${Math.round(gizle)}px`); }, [gizle]);

  useEffect(() => {
    const c = cizerYap(tuvalRef.current);
    cizerRef.current = c;
    return () => { c.dur(); cizerRef.current = null; };
  }, []);
  useEffect(() => {
    if (olcek > 0) cizerRef.current?.ayarla({ w: kutu.w, h: kutu.h, olcek, katlar: dizim.katlar, kapali });
  }, [kutu, olcek, dizim, kapali]);

  return (
    <div className={`sv-sahne ${kapali ? 'kapali' : ''}`} ref={kutuRef} aria-hidden="true"
      style={kutu.h ? { '--svH': `${kutu.h}px`, '--gizle': `${Math.round(gizle)}px` } : undefined}>
      {ekmek && olcek > 0 && <div className="sv-zemin" style={{ width: `${(SAHNE_G * olcek * (ekmek.kucuk ? 0.6 : 0.86))}px` }} />}
      {!ekmek && <p className="sv-bos">Ekmeğini seç, sandviçin burada hazırlansın</p>}
      <canvas className="sv-tuval" ref={tuvalRef} style={{ width: kutu.w, height: kutu.h }} />
    </div>
  );
}
