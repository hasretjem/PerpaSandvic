import { Fragment, memo, useEffect, useMemo, useRef, useState } from 'react';
import { malzemeBolumleri } from '../malzemeGrup';

// Düğmelerin yapıştığı yer: sitede kendin yapta küçülen sandviçin altı, diğerlerinde en üst
const yapisma = (c) => parseFloat(getComputedStyle(c).top) || 0;
const kaydiran = (el) => { let x = el?.parentElement; while (x && !/(auto|scroll)/.test(getComputedStyle(x).overflowY)) x = x.parentElement; return x; };

// Malzemeler bölüm bölüm; bölüm düğmeleri sayfa kayınca en üstte sabit kalır, yana kaymaz (sığmazsa iki satır).
// Düğmeye dokununca kayma efekti olmadan doğrudan o bölüme geçilir (Hasret, 31 Aralık).
// Tezgah tabletinde de aynı diziliş (kasadaki kutu yerleri bırakıldı: sıra farklı olunca düğmeler tam çalışmıyordu).
export default function MalzemeListesi({ liste, kart, bekliyor = false }) {
  const bolumler = useMemo(() => malzemeBolumleri(liste), [liste]);
  const cubukVar = bolumler.length > 1;
  return (
    <div className={`malzeme-bolumlu ${bekliyor ? 'bekliyor' : ''}`}>
      {cubukVar && <BolumCubugu bolumler={bolumler} />}
      {bolumler.map((b) => (
        <Fragment key={b.key}>
          {cubukVar && <h2 className="bolum-ad" data-bolum={b.key}>{b.ad}</h2>}
          <div className="malzeme-izgara">{b.uyeler.map((m, i) => <Fragment key={m.key}>{kart(m, i)}</Fragment>)}</div>
        </Fragment>
      ))}
    </div>
  );
}

// Seçili bölümü kendi tutar: kaydırırken bölüm değişince yalnız düğmeler yenilenir, liste değil
const BolumCubugu = memo(function BolumCubugu({ bolumler }) {
  const cubuk = useRef(null);
  const [secili, setSecili] = useState(null);
  const elle = useRef(false); // düğmeyle geçildi: müşteri kendisi kaydırana kadar o düğme seçili kalır
  useEffect(() => {
    const s = kaydiran(cubuk.current);
    if (!s) return undefined;
    let kare = 0;
    const bak = () => {
      kare = 0;
      if (elle.current || !cubuk.current) return;
      const c = cubuk.current.getBoundingClientRect();
      if (c.top > s.getBoundingClientRect().top + yapisma(cubuk.current) + 2) { setSecili(null); return; } // daha üste yapışmadı
      const l = [...cubuk.current.parentElement.querySelectorAll('[data-bolum]')].filter((b) => b.getBoundingClientRect().top <= c.bottom + 40);
      setSecili(l.length ? l[l.length - 1].dataset.bolum : null);
    };
    const kay = () => { kare = kare || requestAnimationFrame(bak); };
    const birak = () => { elle.current = false; };
    s.addEventListener('scroll', kay, { passive: true });
    s.addEventListener('touchmove', birak, { passive: true });
    s.addEventListener('wheel', birak, { passive: true });
    return () => { cancelAnimationFrame(kare); s.removeEventListener('scroll', kay); s.removeEventListener('touchmove', birak); s.removeEventListener('wheel', birak); };
  }, []);

  function gec(key) {
    const s = kaydiran(cubuk.current);
    const baslik = cubuk.current.parentElement.querySelector(`[data-bolum="${key}"]`);
    if (!s || !baslik) return;
    elle.current = true;
    s.scrollTo({ top: s.scrollTop + baslik.getBoundingClientRect().top - s.getBoundingClientRect().top - yapisma(cubuk.current) - cubuk.current.offsetHeight, behavior: 'instant' });
    setSecili(key);
  }

  return (
    <nav className="bolum-cubuk" ref={cubuk} aria-label="Malzeme bölümleri">
      {bolumler.map((b) => <button type="button" key={b.key} className={secili === b.key ? 'on' : ''} onClick={() => gec(b.key)}>{b.ad}</button>)}
    </nav>
  );
});
