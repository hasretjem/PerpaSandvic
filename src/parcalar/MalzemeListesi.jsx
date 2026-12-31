import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { malzemeBolumleri, malzemeGrubu } from '../malzemeGrup';

const kaydiran = (el) => { let x = el?.parentElement; while (x && !/(auto|scroll)/.test(getComputedStyle(x).overflowY)) x = x.parentElement; return x; };

// Malzemeler bölüm bölüm; bölüm düğmeleri sayfa kayınca en üstte sabit kalır, yana kaymaz (sığmazsa iki satır).
// Düğmeye dokununca kayma efekti olmadan doğrudan o bölüme geçilir (Hasret, 31 Aralık).
// kutular (tezgah tableti): malzemeler kasadaki yerlerinde kalır; düğme o bölümün ilk malzemesine gider, hepsini parlatır.
export default function MalzemeListesi({ liste, kutular, kart, bekliyor = false }) {
  const kok = useRef(null);
  const cubuk = useRef(null);
  const [secili, setSecili] = useState(null);
  const elle = useRef(false); // düğmeyle geçildi: müşteri kendisi kaydırana kadar o düğme seçili kalır
  const bolumler = useMemo(() => malzemeBolumleri(liste), [liste]);
  const cubukVar = bolumler.length > 1;

  useEffect(() => {
    const s = kaydiran(kok.current);
    if (!s || !cubukVar || kutular) return undefined;
    let kare = 0;
    const bak = () => {
      kare = 0;
      if (elle.current || !cubuk.current) return;
      const c = cubuk.current.getBoundingClientRect();
      if (c.top > s.getBoundingClientRect().top + 2) { setSecili(null); return; } // daha üste yapışmadı
      const l = [...kok.current.querySelectorAll('[data-bolum]')].filter((b) => b.getBoundingClientRect().top <= c.bottom + 40);
      setSecili(l.length ? l[l.length - 1].dataset.bolum : null);
    };
    const kay = () => { kare = kare || requestAnimationFrame(bak); };
    const birak = () => { elle.current = false; };
    s.addEventListener('scroll', kay, { passive: true });
    s.addEventListener('touchmove', birak, { passive: true });
    s.addEventListener('wheel', birak, { passive: true });
    return () => { cancelAnimationFrame(kare); s.removeEventListener('scroll', kay); s.removeEventListener('touchmove', birak); s.removeEventListener('wheel', birak); };
  }, [cubukVar, !!kutular]); // eslint-disable-line react-hooks/exhaustive-deps

  function gec(key) {
    const s = kaydiran(kok.current);
    const hepsi = [...kok.current.querySelectorAll(kutular ? `[data-grup="${key}"]` : `[data-bolum="${key}"]`)];
    if (!s || !hepsi.length) return;
    elle.current = true;
    const ust = Math.min(...hepsi.map((x) => x.getBoundingClientRect().top));
    s.scrollTo({ top: s.scrollTop + ust - s.getBoundingClientRect().top - cubuk.current.offsetHeight - (kutular ? 14 : 0), behavior: 'instant' });
    if (kutular) hepsi.forEach((x) => x.animate?.([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' }));
    else setSecili(key);
  }

  return (
    <div className={`malzeme-bolumlu ${bekliyor ? 'bekliyor' : ''}`} ref={kok}>
      {cubukVar && (
        <nav className="bolum-cubuk" ref={cubuk} aria-label="Malzeme bölümleri">
          {bolumler.map((b) => <button type="button" key={b.key} className={secili === b.key ? 'on' : ''} onClick={() => gec(b.key)}>{b.ad}</button>)}
        </nav>
      )}
      {kutular ? (
        <div className="malzeme-izgara">
          {liste.map((m, i) => <div key={m.key} data-grup={malzemeGrubu(m)} style={kutular[i]}>{kart(m, i)}</div>)}
        </div>
      ) : bolumler.map((b) => (
        <Fragment key={b.key}>
          {cubukVar && <h2 className="bolum-ad" data-bolum={b.key}>{b.ad}</h2>}
          <div className="malzeme-izgara">{b.uyeler.map((m, i) => <Fragment key={m.key}>{kart(m, i)}</Fragment>)}</div>
        </Fragment>
      ))}
    </div>
  );
}
