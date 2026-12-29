import { useState } from 'react';
import { TL, tabakFiyat, tabakKalemi, tukendiMi } from '../mantik';
import { git, geri } from '../yonlendirme';
import { EKLE, EKLENDI, TABLET, hipposKutulari, hipposSirala, sepeteGit, eklenince } from '../tablet';
import { Gorsel, Ikon, NotPenceresi } from '../parcalar/parcalar';

// Kendi kahvaltı tabağını yap: Kahvaltı çeşitlerinden dilediğini seç.
export default function Tabak({ menu, sepeteKoyByo, sepetAdet }) {
  const tabak = menu?.tabak;
  const [secim, setSecim] = useState({});
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  // Tükenenler listenin sonuna (tablette yerinde kalır: basılı tutunca kart kaymasın)
  const malzemeler = hipposSirala([...(tabak?.malzemeler || [])], menu, (m) => m.id).map((m, i) => [m, i]).sort((x, y) => (!TABLET && tukendiMi(x[0]) - tukendiMi(y[0])) || x[1] - y[1]).map(([m]) => m);
  const kutular = hipposKutulari(malzemeler, menu, (m) => m.id);
  const fiyat = tabakFiyat(tabak, secim);
  const secilenler = Object.entries(secim).filter(([, a]) => a > 0);

  function degistir(key, fark) {
    setSecim((s) => {
      const yeni = Math.max(0, Math.min(5, (s[key] || 0) + fark));
      const kopya = { ...s, [key]: yeni };
      if (!yeni) delete kopya[key];
      return kopya;
    });
  }
  function ekle() {
    sepeteKoyByo(tabakKalemi(tabak, secim, not));
    setEklendi(true);
    setTimeout(() => { setEklendi(false); setSecim({}); setNot(''); eklenince(); }, TABLET ? 500 : 1200);
  }

  return (
    <div className="yap-sayfa">
      <header className="ust-serit">
        <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
        <h1>Kendi tabağını yap</h1>
        <div className="ust-sag">
          {sepetAdet > 0 && (
            <button type="button" className="ust-sepet" onClick={() => sepeteGit()} aria-label="Sepete git">
              <Ikon ad="sepet" /><span className="rozet">{sepetAdet}</span>
            </button>
          )}
        </div>
      </header>

      {!tabak ? <div className="iskelet" style={{ margin: 16, flex: 1 }} /> : (
        <>
          <div className="yap-secilen" aria-live="polite">
            {secilenler.length === 0
              ? <span className="yap-secilen-bos">Tabağına koymak istediklerine dokun</span>
              : secilenler.map(([key, a]) => {
                const m = malzemeler.find((x) => x.key === key);
                return (
                  <button type="button" key={key} className="secilen-hap" onClick={() => degistir(key, -a)} aria-label={`${m?.ad} çıkar`}>
                    {m?.ad}{a > 1 ? ` ×${a}` : ''} <Ikon ad="kapat" boyut={14} />
                  </button>
                );
              })}
          </div>

          <div className="malzeme-izgara">
            {malzemeler.map((m, i) => {
              const a = secim[m.key] || 0;
              const tk = tukendiMi(m);
              return (
                <div key={m.key} className={`malzeme ${a ? 'secili' : ''} ${tk ? 'tukendi' : ''}`} style={{ '--sira': i, ...kutular?.[i] }} data-tk={m.key}>
                  <button type="button" className="malzeme-dugme" onClick={() => { if (!tk) degistir(m.key, 1); }} aria-label={`${m.ad} ekle`} disabled={tk}>
                    <Gorsel src={m.foto} ad={m.ad} yuvarlak dekupe={m.dekupe} zemin={m.dekupe ? m.zemin : undefined} />
                    <span className="malzeme-isim">{m.ad}</span>
                    <span className="malzeme-fiyat">{tk ? 'Tükendi' : TL(m.fiyat)}</span>
                  </button>
                  {a > 0 && (
                    <>
                      <span className="malzeme-rozet" key={a}>{a}</span>
                      <button type="button" className="malzeme-eksi" onClick={() => degistir(m.key, -1)} aria-label={`${m.ad} azalt`}><Ikon ad="eksi" boyut={16} renk="#fff" kalinlik={3} /></button>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <footer className="yap-alt">
            {not && <p className="urun-not">Notun: {not}</p>}
            <div className="yap-alt-satir">
              <button type="button" className="ikinci-dugme" onClick={() => setNotAcik(true)}><Ikon ad="not" boyut={20} /> {not ? 'Not ✓' : 'Not ekle'}</button>
              <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''} ${secilenler.length ? '' : 'pasif'}`} onClick={ekle} disabled={eklendi || !secilenler.length}>
                {eklendi ? <><Ikon ad="tik" /> {EKLENDI}</> : <>{EKLE} · {TL(fiyat)}</>}
              </button>
            </div>
          </footer>
        </>
      )}

      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik="Tabağın için not" />
    </div>
  );
}
