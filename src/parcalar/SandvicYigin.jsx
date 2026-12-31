import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SAHNE_G, sandvicDiz } from '../sandvic';
import { cizerYap } from '../sandvicCiz';

// Yandan kesit sandviç: seçilen malzeme yukarıdan düşüp kendi sırasındaki yerine oturur, çıkarılınca kalkar.
// Seçerken katlar açık durur; kapali (sepete eklenirken) olunca sıkıca kapanır. Sahneye sığacak kadar küçülür.
// Bütün katlar tek tuvale (canvas) çizilir: ayrı ayrı 60 görsel, zayıf telefonda ekran belleğini doldurup sayfanın
// parçalarını anlık boş bırakıyordu (Hasret, 24 Aralık).
// Sandviç hiç küçülmez (site ve tezgah): kaydırınca olduğu boyda üstte kalır, yalnız üstündeki boşluk gider. İlk malzemeyle
// "Şimdi malzemeleri ekle" yazısı kalkınca o boşluk kapanır (Hasret, 31 Aralık).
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
  const onceki = useRef({ dolu: false, ust: 0, pin: 0 });
  useLayoutEffect(() => {
    const el = kutuRef.current;
    const y = el?.closest('.yap-sayfa')?.style;
    const kayan = el?.closest('.yap-kayan');
    if (!y || !kayan || !kutu.h) return;
    const o = onceki.current;
    const ust = ekmek && dolu ? boy : kutu.h;
    const pin = ekmek ? boy : 0;
    onceki.current = { dolu, ust, pin };
    if (o.ust === ust && o.pin === pin) return;
    const kay = kayan.scrollTop;
    // Yazının boşluğu açılıp kapanırken (ilk malzeme eklendi / son malzeme çıktı) kaydırma payı da düzeltilir; yer bir kez
    // değişir, aradaki fark yalnız transform ile akar: sayfa her karede yeniden dizilmez, hiçbir şey zıplamaz (Hasret'in videosu)
    let yeniKay = kay;
    if (ekmek && o.pin && dolu !== o.dolu) yeniKay = dolu ? Math.max(0, kay - (o.ust - o.pin)) : kay > 0 ? kay + ust - pin : 0;
    y.setProperty('--ust', `${ust}px`);
    y.setProperty('--pin', `${pin}px`);
    if (yeniKay !== kay) kayan.scrollTop = yeniKay;
    if (!o.ust || !ekmek || !o.pin || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const fark = Math.max(o.ust - kay, o.pin) - Math.max(ust - kayan.scrollTop, pin); // sahnenin görünen altı ne kadar oynadı
    if (!fark) return;
    [el.querySelector('.sv-ic'), ...[...kayan.children].filter((x) => !x.contains(el))].forEach((x) => {
      x.getAnimations?.().filter((a) => a.id === 'sv-ak').forEach((a) => a.cancel());
      x.animate?.([{ transform: `translateY(${fark}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out', id: 'sv-ak' });
    });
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
