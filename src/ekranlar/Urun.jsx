import { useState } from 'react';
import { TL, urunBirim } from '../mantik';
import { git, geri } from '../yonlendirme';
import { FotoBuyuk, Gorsel, Ikon, NotPenceresi, Sayac } from '../parcalar/parcalar';
import SandvicSec from './SandvicSec';

const HAP_RENK = ['#FDE9D6', '#E9F1DF', '#FCEFC9', '#F6DDD2', '#E6EEF6', '#F3E3EE'];

// Ürün sayfası: ekrana sığar, kaydırma yok.
export default function Urun({ menu, urunKey, sepeteKoy, sepeteKoyKalem, sepetAdet }) {
  const [sandvicAcik, setSandvicAcik] = useState(false);
  const u = menu?.urunler.find((x) => x.key === urunKey);
  const [porsiyon, setPorsiyon] = useState('tam');
  const [adet, setAdet] = useState(1);
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [fotoAcik, setFotoAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);

  if (!menu) return <div className="urun-sayfa"><div className="iskelet" style={{ flex: 1 }} /></div>;
  if (!u) {
    return (
      <div className="urun-sayfa bos-sayfa">
        <p>Bu ürün şu an menüde yok.</p>
        <button type="button" className="ana-dugme" onClick={() => git('/menu')}>Menüye dön</button>
      </div>
    );
  }
  const iyiler = (u.iyiGider || []).map((k) => menu.urunler.find((x) => x.key === k)).filter(Boolean).slice(0, 2);
  const sandvic = u.tip === 'sandvic';
  const birim = sandvic ? u.fiyat : urunBirim(u, porsiyon);

  function ekle() {
    if (sandvic) { setSandvicAcik(true); return; }
    sepeteKoy(u, porsiyon, adet, not);
    setEklendi(true);
    setTimeout(() => geri(), 650);
  }

  return (
    <div className="urun-sayfa">
      <div className="urun-foto-alan">
        <button type="button" className="urun-foto" onClick={() => setFotoAcik(true)} aria-label="Fotoğrafı büyüt">
          <Gorsel src={u.foto} ad={u.ad} />
          <span className="buyut-ipucu"><Ikon ad="buyut" boyut={16} /> Büyüt</span>
        </button>
        <button type="button" className="yuzen-geri" onClick={geri}><Ikon ad="geri" /> Geri</button>
        {sepetAdet > 0 && (
          <button type="button" className="yuzen-sepet" onClick={() => git('/sepet')}>
            <Ikon ad="sepet" /> <span className="rozet">{sepetAdet}</span>
          </button>
        )}
      </div>

      <div className="urun-bilgi">
        <div className="urun-baslik">
          <h1>{u.ad}</h1>
          <span className="urun-fiyat">{sandvic && Object.keys(u.boylar || {}).length > 1 ? `${TL(birim)}'den` : TL(birim)}</span>
        </div>
        {u.icerik && <p className="urun-icerik">{u.icerik}</p>}
        {u.malzemeler?.length > 0 && (
          <div className="haplar">
            {u.malzemeler.map((m, i) => <span key={m} className="hap" style={{ background: HAP_RENK[i % HAP_RENK.length] }}>{m}</span>)}
          </div>
        )}
        {u.azFiyat && (
          <div className="porsiyon-sec" role="radiogroup" aria-label="Porsiyon">
            {[['az', 'Az porsiyon', u.azFiyat], ['tam', 'Tam porsiyon', u.fiyat]].map(([p, ad, f]) => (
              <button type="button" key={p} role="radio" aria-checked={porsiyon === p} className={porsiyon === p ? 'on' : ''} onClick={() => setPorsiyon(p)}>
                <span>{ad}</span><b>{TL(f)}</b>
              </button>
            ))}
          </div>
        )}
        {iyiler.length > 0 && (
          <div className="iyi-gider">
            <h2>Yanına iyi gider</h2>
            <div className="iyi-gider-liste">
              {iyiler.map((x) => (
                <button type="button" key={x.key} className="iyi-kart" onClick={() => git(`/urun/${encodeURIComponent(x.key)}`)}>
                  <Gorsel src={x.foto} ad={x.ad} />
                  <span><b>{x.ad}</b><small>{TL(x.fiyat)}</small></span>
                </button>
              ))}
            </div>
          </div>
        )}
        {not && <p className="urun-not">Notun: {not}</p>}
      </div>

      <footer className="urun-alt">
        {!sandvic && <div className="urun-alt-ust">
          <button type="button" className="ikinci-dugme" onClick={() => setNotAcik(true)}><Ikon ad="not" boyut={20} /> {not ? 'Notu düzenle' : 'Not ekle'}</button>
          <Sayac adet={adet} buyuk onArti={() => setAdet((a) => Math.min(20, a + 1))} onEksi={() => setAdet((a) => Math.max(1, a - 1))} />
        </div>}
        <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''}`} onClick={ekle} disabled={eklendi}>
          {eklendi ? <><Ikon ad="tik" /> Sepete eklendi</> : sandvic ? <>Ekmeğini seç, sepete ekle</> : <>Sepete ekle · {TL(birim * adet)}</>}
        </button>
      </footer>

      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik={`${u.ad} için not`} />
      {sandvic && sandvicAcik && (
        <SandvicSec acik kapat={() => setSandvicAcik(false)} urun={u} byo={menu.byo} sepeteKoy={(k) => { sepeteKoyKalem(k); setEklendi(true); setTimeout(() => geri(), 650); }} />
      )}
      <FotoBuyuk acik={fotoAcik} kapat={() => setFotoAcik(false)} src={u.foto} ad={u.ad} />
    </div>
  );
}
