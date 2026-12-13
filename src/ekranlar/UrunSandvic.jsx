import { useState } from 'react';
import { TL, sandvicKalemi, tukendiMi } from '../mantik';
import { git, geri } from '../yonlendirme';
import { FotoBuyuk, Gorsel, Ikon, NotPenceresi, Pencere, Sayac } from '../parcalar/parcalar';

const HAP_RENK = ['#FDE9D6', '#E9F1DF', '#FCEFC9', '#F6DDD2', '#E6EEF6', '#F3E3EE'];

// Online sandviç sayfası: ekmek boyu, varsa soru, ekstra malzeme, not ve adet. Ekrana sığar, kaydırma yok.
export default function UrunSandvic({ menu, urunKey, boyBaslangic, sepeteKoy, sepeteKoyKalem, sepetAdet }) {
  const u = menu?.urunler.find((x) => x.key === urunKey);
  const [boy, setBoy] = useState(boyBaslangic && u?.boylar?.[boyBaslangic] ? boyBaslangic : null);
  const [secim, setSecim] = useState({});
  const [ekstra, setEkstra] = useState({});
  const [adet, setAdet] = useState(1);
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [ekstraAcik, setEkstraAcik] = useState(false);
  const [fotoAcik, setFotoAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  const [titre, setTitre] = useState(0);

  if (!u) {
    return (
      <div className="urun-sayfa bos-sayfa">
        <p>Bu ürün şu an menüde yok.</p>
        <button type="button" className="ana-dugme" onClick={() => git('/menu/sandvic')}>Menüye dön</button>
      </div>
    );
  }

  const boylar = [['normal', 'Küçük ekmek'], ['buyuk', 'Büyük ekmek']].filter(([b]) => u.boylar?.[b]);
  const ekstraListe = (menu.byo?.malzemeler || []).filter((m) => (boy ? m.fiyat?.[boy] != null : m.fiyat?.buyuk != null || m.fiyat?.normal != null));
  const secilenEkstra = Object.entries(ekstra).filter(([, a]) => a > 0);
  const kalem = boy ? sandvicKalemi(u, boy, secim, ekstra, menu.byo, not) : null;
  const toplam = kalem ? kalem.birim * adet : 0;
  const musait = !tukendiMi(u);

  function degis(key, fark) {
    setEkstra((e) => {
      const n = Math.max(0, Math.min(5, (e[key] || 0) + fark));
      const k = { ...e, [key]: n };
      if (!n) delete k[key];
      return k;
    });
  }

  function ekle() {
    if (!boy) {
      setTitre((t) => t + 1);
      return;
    }
    const sade = !secilenEkstra.length && !(u.sorular || []).length && !not.trim();
    if (sade) sepeteKoy(u, boy, adet);
    else sepeteKoyKalem({ ...kalem, adet });
    setEklendi(true);
    setTimeout(() => geri(), 650);
  }

  return (
    <div className="urun-sayfa sandvic-sayfa">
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
        </div>
        {(boy === 'buyuk' ? u.icerikBuyuk || u.icerik : u.icerik) && <p className="urun-icerik" key={boy}>{boy === 'buyuk' ? u.icerikBuyuk || u.icerik : u.icerik}</p>}
        {u.malzemeler?.length > 0 && (
          <div className="haplar">
            {u.malzemeler.map((m, i) => {
              const renk = { background: HAP_RENK[i % HAP_RENK.length] };
              // Ekmek boyunun ürün listesinde iki kez geçen malzeme: çerçeve içinde "2×" + iki hap
              const n = (u.haplarBoy?.[boy || 'normal'] || {})[m] || 0;
              if (n >= 2) {
                return (
                  <span key={`${m}-${boy}`} className="hap-cift" aria-label={`${n} porsiyon ${m}`}>
                    <b>{n}×</b><span className="hap" style={renk}>{m}</span><span className="hap" style={renk}>{m}</span>
                  </span>
                );
              }
              return <span key={m} className="hap" style={renk}>{m}</span>;
            })}
          </div>
        )}

        <div className={`ekmek-sec ${titre ? 'titre' : ''}`} key={titre}>
          {!boy && <span className="ekmek-sec-baslik">Ekmek seçin</span>}
          <div className="porsiyon-sec" role="radiogroup" aria-label="Ekmek">
            {boylar.map(([b, ad]) => (
              <button type="button" key={b} role="radio" aria-checked={boy === b} className={boy === b ? 'on' : ''} onClick={() => setBoy(b)}>
                <span>{ad}</span><b>{TL(u.boylar[b].fiyat)}</b>
              </button>
            ))}
          </div>
        </div>

        {(u.sorular || []).map((q) => (
          <div key={q.index} className="sandvic-soru">
            <span className="sandvic-soru-baslik">{q.soru}</span>
            <div className="ss-secenekler">
              {q.secenekler.map((o, i) => {
                const secili = secim[q.index] != null ? Number(secim[q.index]) === o.id : i === 0;
                return (
                  <button type="button" key={o.id} className={secili ? 'on' : ''} onClick={() => setSecim((s) => ({ ...s, [q.index]: o.id }))}>
                    {secili && <Ikon ad="tik" boyut={16} />} {o.ad}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {ekstraListe.length > 0 && (
          <button type="button" className="ss-ekstra-ac" onClick={() => setEkstraAcik(true)}>
            <span>{secilenEkstra.length ? secilenEkstra.map(([k, a]) => `+${ekstraListe.find((m) => m.key === k)?.ad || ''}${a > 1 ? ` ×${a}` : ''}`).join(', ') : 'Ekstra malzeme ekle'}</span>
            <Ikon ad={secilenEkstra.length ? 'not' : 'arti'} boyut={18} />
          </button>
        )}
        {not && <p className="urun-not">Notun: {not}</p>}
      </div>

      <footer className="urun-alt">
        <div className="urun-alt-ust">
          <button type="button" className="ikinci-dugme" onClick={() => setNotAcik(true)}><Ikon ad="not" boyut={20} /> {not ? 'Notu düzenle' : 'Not ekle'}</button>
          <Sayac adet={adet} buyuk onArti={() => setAdet((a) => Math.min(20, a + 1))} onEksi={() => setAdet((a) => Math.max(1, a - 1))} />
        </div>
        <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''} ${boy && musait ? '' : 'pasif'}`} onClick={ekle} disabled={eklendi || !musait}>
          {eklendi ? <><Ikon ad="tik" /> Sepete eklendi</> : !musait ? <>Tükendi</> : boy ? <>Sepete ekle · {TL(toplam)}</> : <>Önce ekmek seçin</>}
        </button>
      </footer>

      <Pencere
        acik={ekstraAcik}
        kapat={() => setEkstraAcik(false)}
        baslik="Ekstra malzeme"
        alt={<button type="button" className="ana-dugme" onClick={() => setEkstraAcik(false)}>Tamam</button>}
      >
        {!boy && <p className="aciklama-kucuk">Fiyatlar büyük ekmeğe göre; küçük ekmek seçince değişir.</p>}
        <div className="ss-ekstralar">
          {ekstraListe.map((m) => {
            const a = ekstra[m.key] || 0;
            const f = m.fiyat?.[boy || 'buyuk'] ?? m.fiyat?.normal;
            return (
              <div key={m.key} className={`ss-ekstra ${a ? 'on' : ''}`}>
                <span className="ss-ekstra-ad">{m.ad}<small>+{TL(f)}</small></span>
                {a > 0 && <button type="button" aria-label="Azalt" onClick={() => degis(m.key, -1)}><Ikon ad="eksi" boyut={16} /></button>}
                {a > 0 && <b>{a}</b>}
                <button type="button" aria-label="Ekle" onClick={() => degis(m.key, 1)}><Ikon ad="arti" boyut={16} /></button>
              </div>
            );
          })}
        </div>
      </Pencere>
      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik={`${u.ad} için not`} />
      <FotoBuyuk acik={fotoAcik} kapat={() => setFotoAcik(false)} src={u.foto} ad={u.ad} />
    </div>
  );
}

