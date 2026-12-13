import { useLayoutEffect, useRef, useState } from 'react';
import { TL, ekmekKartlari, sandvicKalemi, tukendiMi } from '../mantik';
import { git, geri } from '../yonlendirme';
import { FotoAd, FotoBuyuk, Gorsel, Ikon, NotPenceresi, Pencere, Sayac, adGorseldeMi } from '../parcalar/parcalar';

const HAP_RENK = ['#FDE9D6', '#E9F1DF', '#FCEFC9', '#F6DDD2', '#E6EEF6', '#F3E3EE'];

// Online sandviç sayfası: 4 ekmek kartı (fiyat seçilen ekmeğin boyundan), varsa soru, ekstra malzeme, not ve adet.
export default function UrunSandvic({ menu, urunKey, sepeteKoySandvic, sepetAdet }) {
  const u = menu?.urunler.find((x) => x.key === urunKey);
  const [ekmekKod, setEkmekKod] = useState(null);
  const [secim, setSecim] = useState({});
  const [ekstra, setEkstra] = useState({});
  const [adet, setAdet] = useState(1);
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [ekstraAcik, setEkstraAcik] = useState(false);
  const [fotoAcik, setFotoAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  const [titre, setTitre] = useState(0);
  const haplarRef = useRef(null);

  // Malzeme hapları tek satıra sığsın: sığmazsa yazı 15px'ten 10px'e kadar küçülür, yine sığmazsa alt satıra geçer
  useLayoutEffect(() => {
    const el = haplarRef.current;
    if (!el) return undefined;
    const sigdir = () => {
      el.classList.remove('sar');
      let fs = 15;
      el.style.setProperty('--hf', `${fs}px`);
      while (el.scrollWidth > el.clientWidth + 1 && fs > 10) {
        fs -= 0.5;
        el.style.setProperty('--hf', `${fs}px`);
      }
      if (el.scrollWidth > el.clientWidth + 1) el.classList.add('sar');
    };
    sigdir();
    window.addEventListener('resize', sigdir);
    return () => window.removeEventListener('resize', sigdir);
  });

  if (!u) {
    return (
      <div className="urun-sayfa bos-sayfa">
        <p>Bu ürün şu an menüde yok.</p>
        <button type="button" className="ana-dugme" onClick={() => git('/menu/sandvic')}>Menüye dön</button>
      </div>
    );
  }

  const kartlar = ekmekKartlari(menu, u);
  const ekmek = kartlar.find((k) => k.kod === ekmekKod) || null;
  const boy = ekmek?.boy || null;
  const ekstraListe = (menu.byo?.malzemeler || []).filter((m) => (boy ? m.fiyat?.[boy] != null : m.fiyat?.buyuk != null || m.fiyat?.normal != null));
  const secilenEkstra = Object.entries(ekstra).filter(([, a]) => a > 0);
  const kalem = boy ? sandvicKalemi(u, boy, secim, ekstra, menu.byo, not, ekmek) : null;
  const toplam = kalem ? kalem.birim * adet : 0;
  const musait = !tukendiMi(u);
  const adFotoda = adGorseldeMi(u);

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
    sepeteKoySandvic(kalem, adet);
    setEklendi(true);
    setTimeout(() => geri(), 650);
  }

  return (
    <div className="urun-sayfa sandvic-sayfa">
      <div className="urun-foto-alan">
        <button type="button" className="urun-foto" onClick={() => setFotoAcik(true)} aria-label={`${u.ad} fotoğrafını büyüt`}>
          <Gorsel src={u.foto} ad={u.ad} />
          <FotoAd u={u} sayfa />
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
        {!adFotoda && (
          <div className="urun-baslik">
            <h1>{u.ad}</h1>
          </div>
        )}
        {u.malzemeler?.length > 0 && (
          <div className="haplar" ref={haplarRef}>
            {u.malzemeler.map((m, i) => {
              const renk = { background: HAP_RENK[i % HAP_RENK.length] };
              // Ekmek boyunda iki kez konan malzeme: çerçeve içinde "2×" + tek hap
              const n = (u.haplarBoy?.[boy || 'normal'] || {})[m] || 0;
              if (n >= 2) {
                return (
                  <span key={`${m}-${boy}`} className="hap-cift" aria-label={`${n} porsiyon ${m}`}>
                    <b>{n}×</b><span className="hap" style={renk}>{m}</span>
                  </span>
                );
              }
              return <span key={m} className="hap" style={renk}>{m}</span>;
            })}
          </div>
        )}

        <div className={`ekmek-sec ${titre ? 'titre' : ''}`} key={titre}>
          <span className="ekmek-sec-baslik">{ekmek ? ekmek.ad : 'Ekmeğinizi seçin'}</span>
          <div className="ekmek-kartlari" role="radiogroup" aria-label="Ekmek">
            {kartlar.map((k) => (
              <button type="button" key={k.kod} role="radio" aria-checked={ekmekKod === k.kod} className={`ekmek-kart ${ekmekKod === k.kod ? 'on' : ''}`} onClick={() => setEkmekKod(k.kod)} aria-label={`${k.ad}, ${TL(u.boylar[k.boy].fiyat)}`}>
                <span className="ekmek-kart-foto">
                  {k.foto ? <Gorsel src={k.foto} ad={k.ad} className="dekupe" /> : <Ikon ad="sandvic" boyut={30} renk="#B4693A" kalinlik={1.6} />}
                  {ekmekKod === k.kod && <i className="ekmek-kart-tik"><Ikon ad="tik" boyut={14} renk="#fff" kalinlik={3} /></i>}
                </span>
                <span className="ekmek-kart-ad">{k.kisa}</span>
                <b>{TL(u.boylar[k.boy].fiyat)}</b>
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

        <div className="ss-ek-satir">
          {ekstraListe.length > 0 && (
            <button type="button" className="ss-ekstra-ac" onClick={() => setEkstraAcik(true)}>
              <span>{secilenEkstra.length ? secilenEkstra.map(([k, a]) => `+${ekstraListe.find((m) => m.key === k)?.ad || ''}${a > 1 ? ` ×${a}` : ''}`).join(', ') : 'Ekstra malzeme'}</span>
              <Ikon ad={secilenEkstra.length ? 'not' : 'arti'} boyut={18} />
            </button>
          )}
          <button type="button" className="ss-ekstra-ac ss-not-ac" onClick={() => setNotAcik(true)}>
            <span>{not ? 'Notu düzenle' : 'Not ekle'}</span>
            <Ikon ad="not" boyut={18} />
          </button>
        </div>
        {not && <p className="urun-not">Notun: {not}</p>}
      </div>

      <footer className="urun-alt urun-alt-tek">
        <Sayac adet={adet} buyuk onArti={() => setAdet((a) => Math.min(20, a + 1))} onEksi={() => setAdet((a) => Math.max(1, a - 1))} />
        <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''} ${boy && musait ? '' : 'pasif'}`} onClick={ekle} disabled={eklendi || !musait}>
          {eklendi ? <><Ikon ad="tik" /> Eklendi</> : !musait ? <>Tükendi</> : boy ? <>Sepete ekle · {TL(toplam)}</> : <>Önce ekmek seçin</>}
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
