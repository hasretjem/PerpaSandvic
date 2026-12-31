import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SAHNE_G, sandvicDiz } from '../sandvic';
import { cizerYap } from '../sandvicCiz';

// Yandan kesit sandviç: seçilen malzeme yukarıdan düşüp kendi sırasındaki yerine oturur, çıkarılınca kalkar.
// Seçerken katlar açık durur; kapali (sepete eklenirken) olunca sıkıca kapanır. Sahneye sığacak kadar küçülür.
// Bütün katlar tek tuvale (canvas) çizilir: ayrı ayrı 60 görsel, zayıf telefonda ekran belleğini doldurup sayfanın
// parçalarını anlık boş bırakıyordu (Hasret, 24 Aralık).
// Sitede sandviç hiç küçülmez: kaydırınca olduğu boyda üstte kalır, yalnız üstündeki boşluk gider. İlk malzemeyle
// "Şimdi malzemeleri ekle" yazısı kalkınca o boşluk kapanır. Tablette kaydırınca küçülerek kaybolur (Hasret, 31 Aralık).
// Ekmek seçilmemişken sahneyi kırmızı "Önce ekmeğini seç" perdesi kaplar, seçilince yukarı sıyrılır.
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
      const h = Math.round(Math.min(240, Math.max(150, window.innerHeight * 0.25))); // stil.css: --sahne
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

  // --ust: sahnenin boyu, --pin: kaydırınca üstte kalan kısmı. Ekmek seçilmemişken perde tamamen kayar gider.
  const dolu = secim.length > 0;
  const boy = olcek ? Math.min(kutu.h, Math.max(80, Math.round(acik.yukseklik * olcek) + 20)) : kutu.h;
  useLayoutEffect(() => {
    const y = kutuRef.current?.closest('.yap-sayfa')?.style;
    if (!y || !kutu.h) return;
    y.setProperty('--ust', `${ekmek && dolu ? boy : kutu.h}px`);
    y.setProperty('--pin', `${ekmek ? boy : 0}px`);
  }, [!!ekmek, dolu, boy, kutu.h]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = cizerYap(tuvalRef.current);
    cizerRef.current = c;
    return () => { c.dur(); cizerRef.current = null; };
  }, []);
  useEffect(() => {
    if (olcek > 0) cizerRef.current?.ayarla({ w: kutu.w, h: kutu.h, olcek, katlar: dizim.katlar, kapali });
  }, [kutu, olcek, dizim, kapali]);

  return (
    <div className={`sv-sahne ${kapali ? 'kapali' : ''} ${ekmek ? 'ekmekli' : ''}`} ref={kutuRef} aria-hidden="true">
      <div className="sv-ic">
        {ekmek && <i className="sv-golge" />}
        <canvas className="sv-tuval" ref={tuvalRef} style={{ width: kutu.w, height: kutu.h }} />
        <p className={`sv-simdi ${ekmek && !secim.length && !kapali ? 'gorun' : ''}`}>Şimdi malzemeleri ekle</p>
      </div>
      <div className="sv-perde">
        <div className="sv-ic">
          <p><span>Önce</span><span>ekmeğini</span><span>seç</span></p>
          <svg viewBox="0 0 92 104" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 10c34 2 50 28 45 80" /><path d="M35 70c8 6 16 13 22 22 6-10 13-18 23-25" /></svg>
        </div>
      </div>
    </div>
  );
}
