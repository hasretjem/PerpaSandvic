import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SAHNE_G, sandvicDiz } from '../sandvic';

// Yandan kesit sandviç: seçilen malzeme yukarıdan düşüp kendi sırasındaki yerine oturur, çıkarılınca kalkar.
// Seçerken katlar açık durur; kapali (sepete eklenirken) olunca sıkıca kapanır. Sahneye sığacak kadar küçülür.
// Sayfadaki --p (0 → 1, malzeme listesi kaydırıldıkça) arttıkça sahne üstten kısalır: sandviç aynı boyda kalır,
// üst ekmeğin büyük kısmı başlığın altına girer (salatadaki yarım kase gibi).
export default function SandvicYigin({ ekmek, secim, kapali }) {
  const kutuRef = useRef(null);
  const [kutu, setKutu] = useState({ w: 0, h: 0 });
  // Genişlik ölçülür; yükseklik ekrandan hesaplanır (sahne kaydırınca kısaldığı için ölçülen değer kullanılmaz)
  useLayoutEffect(() => {
    const el = kutuRef.current;
    if (!el) return undefined;
    const olc = () => setKutu({ w: el.clientWidth, h: Math.round(Math.min(240, Math.max(150, window.innerHeight * 0.25))) });
    olc();
    const ro = new ResizeObserver(olc);
    ro.observe(el);
    window.addEventListener('resize', olc);
    return () => { ro.disconnect(); window.removeEventListener('resize', olc); };
  }, []);

  const acik = useMemo(() => sandvicDiz(ekmek, secim, 'acik'), [ekmek, secim]);
  const siki = useMemo(() => sandvicDiz(ekmek, secim, 'siki'), [ekmek, secim]);
  const dizim = kapali ? siki : acik;
  const giden = useGidenler(dizim.katlar);

  // Ölçek açık dizime göre: kapanırken sandviç büyümez, yerinde sıkışır
  const yuk = Math.max(acik.yukseklik, 420);
  const olcek = kutu.w && kutu.h ? Math.min((kutu.w * 0.94) / SAHNE_G, (kutu.h - 14) / yuk, 0.62) : 0;
  // Kaydırınca gizlenecek kısım: sandviçin üstündeki boşluk + üst ekmeğin ~%72'si; en az 70 px görünür kalır
  const ust = dizim.katlar.find((k) => k.key === 'ekmek-ust');
  const ustBos = kutu.h - 10 - dizim.yukseklik * olcek;
  const gizle = ust && olcek ? Math.max(0, Math.min(kutu.h - 70, ustBos + ust.h * 0.72 * olcek)) : 0;

  return (
    <div className={`sv-sahne ${kapali ? 'kapali' : ''}`} ref={kutuRef} aria-hidden="true"
      style={kutu.h ? { '--svH': `${kutu.h}px`, '--gizle': `${Math.round(gizle)}px` } : undefined}>
      {ekmek && olcek > 0 && (
        <>
          <div className="sv-zemin" style={{ width: `${(SAHNE_G * olcek * (ekmek.kucuk ? 0.6 : 0.86))}px` }} />
          <div className="sv-yigin" style={{ width: SAHNE_G, height: yuk, transform: `translateX(-50%) scale(${olcek})` }}>
            {[...dizim.katlar, ...giden].map((k) => (
              <img
                key={k.key} src={k.src} alt="" draggable="false"
                className={`sv-kat ${k.key.startsWith('ekmek') ? 'ekmek' : ''} ${k.gidiyor ? 'gidiyor' : ''}`}
                style={{ left: k.x, bottom: k.alt, width: k.w, height: k.h, zIndex: k.z }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Çıkarılan katlar kalkış animasyonu bitene kadar son yerlerinde kalır
function useGidenler(katlar) {
  const onceki = useRef(katlar);
  const [giden, setGiden] = useState([]);
  const zamanlar = useRef([]);
  useEffect(() => () => zamanlar.current.forEach(clearTimeout), []);
  useEffect(() => {
    const simdi = new Set(katlar.map((k) => k.key));
    const yeni = onceki.current.filter((k) => !simdi.has(k.key)).map((k) => ({ ...k, key: `${k.key}~${Date.now()}`, gidiyor: true }));
    onceki.current = katlar;
    if (!yeni.length) return;
    setGiden((g) => [...g, ...yeni]);
    zamanlar.current.push(setTimeout(() => setGiden((g) => g.filter((x) => !yeni.includes(x))), 380));
  }, [katlar]);
  return giden;
}
