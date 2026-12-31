import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TL, ekmekEklenebilir, ekmekEngelli, ekmekKartlari, ekmekYokMu, sandvicKalemi, tukendiMi } from '../mantik';
import EkmekSecici, { useEkmekSayaci } from '../parcalar/EkmekSecici';
import MalzemeKart from '../parcalar/MalzemeKart';
import { useSigdir } from '../sigdir';
import { git, geri } from '../yonlendirme';
import { EKLE, TABLET, sepeteGit, eklenince } from '../tablet';
import { SANDVIC_NOTLARI } from '../tercih';
import EkmekDugmeleri from '../parcalar/EkmekDugmeleri';
import { FotoAd, FotoBuyuk, Gorsel, Ikon, NotPenceresi, Pencere, Sayac, adGorseldeMi } from '../parcalar/parcalar';

const HAP_RENK = ['#FDE9D6', '#E9F1DF', '#FCEFC9', '#F6DDD2', '#E6EEF6', '#F3E3EE'];

// Online sandviç sayfası: 4 ekmek kartı (fiyat seçilen ekmeğin boyundan), varsa soru, ekstra malzeme, not ve adet.
export default function UrunSandvic({ menu, urunKey, boyBaslangic, sepeteKoySandvic, sepet, sepetAdet }) {
  const u = menu?.urunler.find((x) => x.key === urunKey);
  const [ekmekKod, setEkmekKod] = useState(() => (boyBaslangic && u && ekmekKartlari(menu, u).find((k) => k.boy === boyBaslangic && !ekmekEngelli(k))?.kod) || null);
  const [secim, setSecim] = useState({});
  const [ekstra, setEkstra] = useState({});
  const [cikar, setCikar] = useState([]); // dokunulan malzeme çıkarılır (fiyat düşmez), tekrar dokununca geri gelir
  const [adetSec, setAdet] = useState(1);
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [ekstraAcik, setEkstraAcik] = useState(false);
  const [fotoAcik, setFotoAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  const [titre, setTitre] = useState(0);
  const haplarRef = useRef(null);
  const sayfaRef = useRef(null);
  useEkmekSayaci(menu && u ? ekmekKartlari(menu, u) : []);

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

  useSigdir(sayfaRef); // hap satırı küçüldükten sonra ölçülür

  // Seçilmiş ekstra sonradan tükenirse seçimden çıkar
  const tukenen = Object.keys(ekstra).filter((k) => tukendiMi(menu?.byo?.malzemeler?.find((m) => m.key === k))).join(',');
  useEffect(() => {
    if (tukenen) setEkstra((e) => { const y = { ...e }; tukenen.split(',').forEach((k) => delete y[k]); return y; });
  }, [tukenen]);

  if (!u) {
    return (
      <div className="urun-sayfa bos-sayfa">
        <p>Bu ürün şu an menüde yok.</p>
        <button type="button" className="ana-dugme" onClick={() => git('/menu/sandvic')}>Menüye dön</button>
      </div>
    );
  }

  const kartlar = ekmekKartlari(menu, u);
  const ekmek = kartlar.find((k) => k.kod === ekmekKod && !ekmekEngelli(k)) || null; // seçili ekmek sonradan tükenirse seçim düşer
  const boy = ekmek?.boy || null;
  // Hippos'ta "N kaldı" verilen ekmek: sepettekiler düşülünce en fazla kalan kadar
  const enCok = Math.min(20, ekmekEklenebilir(sepet, menu, ekmek));
  const dolu = !!ekmek && enCok <= 0 && !eklendi;
  const adet = Math.max(1, Math.min(adetSec, enCok));
  const ekstraListe = (menu.byo?.malzemeler || []).filter((m) => (boy ? m.fiyat?.[boy] != null : m.fiyat?.buyuk != null || m.fiyat?.normal != null));
  const secilenEkstra = Object.entries(ekstra).filter(([, a]) => a > 0);
  const ekstraFiyat = (m) => m.fiyat?.[boy || 'buyuk'] ?? m.fiyat?.normal;
  const cikolata = /bal.*kaymak/i.test(u.ad) ? ekstraListe.find((m) => /[çc]ikolata|[çc]okokrem|nutella/i.test(m.ad) && !tukendiMi(m) && !(u.malzemeler || []).includes(m.ad)) : null;
  const ekstraTutar = secilenEkstra.reduce((t, [k, a]) => { const m = ekstraListe.find((x) => x.key === k); return t + (m ? (Number(ekstraFiyat(m)) || 0) * a : 0); }, 0);
  const kalem = boy ? sandvicKalemi(u, boy, secim, ekstra, menu.byo, not, ekmek, (u.malzemeler || []).filter((m) => cikar.includes(m))) : null;
  const toplam = kalem ? kalem.birim * adet : 0;
  const musait = !tukendiMi(u) && !ekmekYokMu(menu, u);
  const adFotoda = adGorseldeMi(u);

  function degis(key, fark) {
    setEkstra((e) => {
      const n = Math.max(0, Math.min(5, (e[key] || 0) + fark));
      const k = { ...e, [key]: n };
      if (!n) delete k[key];
      return k;
    });
  }

  // Soruda (hangi ezme?) hiçbir seçenek seçili gelmez, seçilmeden sepete eklenmez (Hasret, 31 Aralık)
  const bosSoru = (u.sorular || []).find((q) => secim[q.index] == null) || null;

  function ekle() {
    if (!boy) {
      setTitre((t) => t + 1);
      sayfaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (dolu) return;
    if (bosSoru) { // soruya kay ve salla
      const el = sayfaRef.current?.querySelector(`[data-soru="${bosSoru.index}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.animate?.([{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 400, delay: 250 });
      return;
    }
    sepeteKoySandvic(kalem, adet);
    setEklendi(true);
    setTimeout(() => { eklenince(false); geri(); }, 650);
  }

  return (
    <div className="urun-sayfa sandvic-sayfa" ref={sayfaRef}>
      <div className="urun-foto-alan">
        <button type="button" className="urun-foto" onClick={() => setFotoAcik(true)} aria-label={`${u.ad} fotoğrafını büyüt`}>
          <Gorsel src={u.foto} ad={u.ad} />
          <FotoAd u={u} sayfa />
          <span className="buyut-ipucu"><Ikon ad="buyut" boyut={16} /> Büyüt</span>
        </button>
        <button type="button" className="yuzen-geri" onClick={geri}><Ikon ad="geri" /> Geri</button>
        {sepetAdet > 0 && (
          <button type="button" className="yuzen-sepet" onClick={() => sepeteGit()}>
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
        {u.malzemeler?.length > 0 && <div className="haplar-ipucu">İstemediğin malzemeye dokun, çıkaralım.</div>}
        {u.malzemeler?.length > 0 && (
          <div className="haplar" ref={haplarRef}>
            {u.malzemeler.map((m, i) => {
              const renk = { background: HAP_RENK[i % HAP_RENK.length] };
              const yok = cikar.includes(m);
              const dokun = () => setCikar((c) => (c.includes(m) ? c.filter((x) => x !== m) : [...c, m]));
              const hap = <button type="button" className={`hap hap-dugme ${yok ? 'cikti' : ''}`} style={renk} onClick={dokun} aria-pressed={yok} title={yok ? 'Geri ekle' : 'Çıkar'}>{m}</button>;
              // Ekmek boyunda iki kez konan malzeme: çerçeve içinde "2×" + tek hap
              const n = (u.haplarBoy?.[boy || 'normal'] || {})[m] || 0;
              if (n >= 2 && !yok) {
                return (
                  <span key={`${m}-${boy}`} className="hap-cift" aria-label={`${n} porsiyon ${m}`}>
                    <b>{n}×</b>{hap}
                  </span>
                );
              }
              return <span key={m}>{hap}</span>;
            })}
          </div>
        )}

        <div className={`ekmek-sec ${titre ? 'titre' : ''}`} key={titre}>
          <span className={`ekmek-sec-baslik ${ekmek ? 'secili' : ''}`}>{ekmek ? ekmek.ad : 'Ekmeğinizi seçin'}</span>
          {/* Tezgah tabletinde ekmek fotoğrafları yok: dört ekmek ince bir şeritte, fiyatıyla */}
          {TABLET
            ? <EkmekDugmeleri kartlar={kartlar} secili={ekmek?.kod} sec={(k) => setEkmekKod(k.kod)} fiyat={(k) => TL(u.boylar[k.boy].fiyat)} dolu={dolu} fotosuz />
            : <EkmekSecici kartlar={kartlar} secili={ekmek?.kod} sec={(k) => setEkmekKod(k.kod)} fiyat={(k) => TL(u.boylar[k.boy].fiyat)} dolu={dolu} />}
        </div>

        {/* Bal Kaymak: ekmeğin altında çikolata önerisi; tutarı ekstra malzemedeki fiyatı (Hasret, 31 Aralık) */}
        {cikolata && (
          <button type="button" className={`cikolata-sor ${ekstra[cikolata.key] ? 'on' : ''}`} aria-pressed={!!ekstra[cikolata.key]} onClick={() => degis(cikolata.key, ekstra[cikolata.key] ? -5 : 1)}>
            <Gorsel src={cikolata.foto} ad={cikolata.ad} yuvarlak dekupe={cikolata.dekupe} zemin={cikolata.dekupe ? cikolata.zemin : undefined} />
            <span><b>Çikolata ister misiniz?</b><small>+{TL(ekstraFiyat(cikolata))}</small></span>
            <i>{ekstra[cikolata.key] ? <><Ikon ad="tik" boyut={18} renk="#fff" /> Eklendi</> : <><Ikon ad="arti" boyut={18} renk="#fff" /> Ekle</>}</i>
          </button>
        )}

        {(u.sorular || []).map((q) => (
          <div key={q.index} className="sandvic-soru" data-soru={q.index}>
            <span className="sandvic-soru-baslik">{q.soru}</span>
            <div className="ss-secenekler">
              {q.secenekler.map((o) => {
                const secili = secim[q.index] != null && Number(secim[q.index]) === o.id;
                return (
                  <button type="button" key={o.id} className={secili ? 'on' : ''} onClick={() => setSecim((s) => ({ ...s, [q.index]: o.id }))}>
                    {secili && <Ikon ad="tik" boyut={16} />} {o.ad}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {not && <p className="urun-not">Notun: {not}</p>}
      </div>

      <footer className="urun-alt urun-alt-tek">
        <div className="ss-ek-satir">
          {ekstraListe.length > 0 && (
            <button type="button" className="ss-ekstra-ac" onClick={() => setEkstraAcik(true)}>
              <span>{secilenEkstra.length ? secilenEkstra.map(([k, a]) => `+${ekstraListe.find((m) => m.key === k)?.ad || ''}${a > 1 ? ` ×${a}` : ''}`).join(', ') : 'Ekstra malzeme'}</span>
              <Ikon ad={secilenEkstra.length ? 'not' : 'arti'} boyut={18} />
            </button>
          )}
          <button type="button" className={`ss-ekstra-ac ss-not-ac not-dugme ${not ? 'var' : ''}`} onClick={() => setNotAcik(true)}>
            <span>{not ? 'Notu düzenle' : 'Not ekle'}</span>
            <Ikon ad="not" boyut={18} />
          </button>
        </div>
        <Sayac adet={adet} buyuk artiPasif={adet >= enCok} onArti={() => setAdet(Math.min(Math.max(1, enCok), adet + 1))} onEksi={() => setAdet(Math.max(1, adet - 1))} />
        <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''} ${boy && musait && !dolu ? '' : 'pasif'}`} onClick={ekle} disabled={eklendi || !musait || dolu}>
          {eklendi ? <><Ikon ad="tik" /> Eklendi</> : !musait ? <>Tükendi</> : dolu ? <>Başka ekmek seçin</> : boy ? <>{EKLE} · {TL(toplam)}</> : <>Önce ekmek seçin</>}
        </button>
      </footer>

      <Pencere
        acik={ekstraAcik}
        kapat={() => setEkstraAcik(false)}
        baslik="Ekstra malzeme"
        alt={<button type="button" className="ana-dugme" onClick={() => setEkstraAcik(false)}>Tamam{ekstraTutar > 0 ? ` · +${TL(ekstraTutar)}` : ''}</button>}
      >
        {!boy && <p className="aciklama-kucuk">Fiyatlar büyük ekmeğe göre; küçük ekmek seçince değişir.</p>}
        <div className="malzeme-izgara ss-izgara">
          {ekstraListe.map((m, i) => <MalzemeKart key={m.key} m={m} sira={i} tk={`${m.key}|${boy || 'buyuk'}`} adet={ekstra[m.key] || 0} fiyat={ekstraFiyat(m)} degis={degis} />)}
        </div>
      </Pencere>
      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik={`${u.ad} için not`} hazir={/kaymak|çikolata/i.test(u.ad) ? null : SANDVIC_NOTLARI} />
      <FotoBuyuk acik={fotoAcik} kapat={() => setFotoAcik(false)} src={u.foto} ad={u.ad} />
    </div>
  );
}
