import { useRef, useState } from 'react';
import { TL, tabakFiyat, tabakKalemi } from '../mantik';
import { git, geri } from '../yonlendirme';
import { EKLE, EKLENDI } from '../tablet';
import { Ikon, NotPenceresi, SiparisBitir } from '../parcalar/parcalar';
import Kahvaltiliklar, { secimDegis } from '../parcalar/Kahvaltiliklar';

// Kendi kahvaltı tabağını yap: Kahvaltı çeşitlerinden dilediğini seç.
export default function Tabak({ menu, sepeteKoyByo, sepetAdet }) {
  const tabak = menu?.tabak;
  const [secim, setSecim] = useState({});
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  const kayanRef = useRef(null);
  const malzemeler = tabak?.malzemeler || [];
  const fiyat = tabakFiyat(tabak, secim);
  const secilenler = Object.entries(secim).filter(([, a]) => a > 0);

  function degistir(key, fark) {
    setSecim((s) => secimDegis(s, key, fark));
  }
  function ekle() {
    sepeteKoyByo(tabakKalemi(tabak, secim, not));
    setEklendi(true);
    setTimeout(() => { setEklendi(false); setSecim({}); setNot(''); kayanRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); }, 1200);
  }

  return (
    <div className="yap-sayfa">
      <header className="ust-serit">
        <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
        <h1>Kendi tabağını yap</h1>
        <div className="ust-sag">
          {sepetAdet > 0 && (
            <SiparisBitir adet={sepetAdet} />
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

          <div className="tabak-kayan" ref={kayanRef}><Kahvaltiliklar menu={menu} secim={secim} degis={degistir} arti="" /></div>

          <footer className="yap-alt">
            {not && <p className="urun-not">Notun: {not}</p>}
            <div className="yap-alt-satir">
              <button type="button" className={`ikinci-dugme not-dugme ${not ? 'var' : ''}`} onClick={() => setNotAcik(true)}><Ikon ad="not" boyut={20} /> {not ? 'Not ✓' : 'Not ekle'}</button>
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
