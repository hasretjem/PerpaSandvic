import { useMemo, useState } from 'react';
import { TL, byoFiyat, byoKalemi, ekmekKartlari } from '../mantik';
import { git, geri } from '../yonlendirme';
import { Gorsel, Ikon, NotPenceresi } from '../parcalar/parcalar';

// Kendi sandviçini yap: Kahvaltı ve Sandviç'te aynı ekran. Animasyon yok.
export default function Yap({ menu, boyBaslangic, sepeteKoyByo, sepetAdet }) {
  const byo = menu?.byo;
  const [ekmekKod, setEkmekKod] = useState(null);
  const [secim, setSecim] = useState({});
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);

  // Sandviç sayfasındaki ekmek kartlarının aynısı (boy + ekmek tek seçimde), tek satırda
  const ekmekFiyat = (k) => byo?.ekmekler?.find((e) => e.key === k.ekmekKey)?.fiyat?.[k.boy];
  const kartlar = useMemo(() => ekmekKartlari(menu).filter((k) => k.ekmekKey && ekmekFiyat(k) != null), [menu]); // eslint-disable-line react-hooks/exhaustive-deps
  const kart = kartlar.find((k) => k.kod === ekmekKod)
    || kartlar.find((k) => k.boy === (boyBaslangic || 'buyuk')) || kartlar[0] || null;
  const boy = kart?.boy || boyBaslangic || 'buyuk';
  const seciliEkmek = kart?.ekmekKey || null;
  const malzemeler = useMemo(() => (byo?.malzemeler || []).filter((m) => m.fiyat?.[boy] != null), [byo, boy]);
  const fiyat = byo ? byoFiyat(byo, boy, seciliEkmek, secim) : 0;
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
    sepeteKoyByo(byoKalemi(byo, boy, seciliEkmek, secim, not));
    setEklendi(true);
    setTimeout(() => {
      setEklendi(false);
      setSecim({});
      setNot('');
    }, 1200);
  }

  if (!byo) {
    return (
      <div className="yap-sayfa">
        <UstSatir sepetAdet={sepetAdet} />
        <div className="iskelet" style={{ margin: 16, flex: 1 }} />
      </div>
    );
  }

  return (
    <div className="yap-sayfa">
      <UstSatir sepetAdet={sepetAdet} />

      <div className="yap-secim">
        <div className="ekmek-kartlari sik" role="radiogroup" aria-label="Ekmek">
          {kartlar.map((k) => {
            const on = kart?.kod === k.kod;
            return (
              <button type="button" key={k.kod} role="radio" aria-checked={on} className={`ekmek-kart ${on ? 'on' : ''}`} onClick={() => setEkmekKod(k.kod)} aria-label={`${k.ad}, ${TL(ekmekFiyat(k))}`}>
                <span className="ekmek-kart-foto">
                  {k.foto ? <Gorsel src={k.foto} ad={k.ad} className="dekupe" /> : <Ikon ad="sandvic" boyut={26} renk="#B4693A" kalinlik={1.6} />}
                  {on && <i className="ekmek-kart-tik"><Ikon ad="tik" boyut={12} renk="#fff" kalinlik={3} /></i>}
                </span>
                <span className="ekmek-kart-ad">{k.kisa}</span>
                <b>{TL(ekmekFiyat(k))}</b>
              </button>
            );
          })}
        </div>
      </div>

      <div className="yap-secilen" aria-live="polite">
        {secilenler.length === 0
          ? <span className="yap-secilen-bos">Malzemelere dokunarak ekle</span>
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
          return (
            <div key={m.key} className={`malzeme ${a ? 'secili' : ''}`} style={{ '--sira': i }}>
              <button type="button" className="malzeme-dugme" onClick={() => degistir(m.key, 1)} aria-label={`${m.ad} ekle`}>
                <Gorsel src={m.foto} ad={m.ad} yuvarlak dekupe={m.dekupe} zemin={m.dekupe ? m.zemin : undefined} />
                <span className="malzeme-isim">{m.ad}</span>
                <span className="malzeme-fiyat">+{TL(m.fiyat[boy])}</span>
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
          <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''}`} onClick={ekle} disabled={eklendi || !seciliEkmek}>
            {eklendi ? <><Ikon ad="tik" /> Sepete eklendi</> : <>Sepete ekle · {TL(fiyat)}</>}
          </button>
        </div>
      </footer>

      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik="Sandviçin için not" />
    </div>
  );
}

function UstSatir({ sepetAdet }) {
  return (
    <header className="ust-serit">
      <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
      <h1>Kendi sandviçini yap</h1>
      <div className="ust-sag">
        {sepetAdet > 0 && (
          <button type="button" className="ust-sepet" onClick={() => git('/sepet')} aria-label="Sepete git">
            <Ikon ad="sepet" /><span className="rozet">{sepetAdet}</span>
          </button>
        )}
      </div>
    </header>
  );
}
