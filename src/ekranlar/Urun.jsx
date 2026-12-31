import { useRef, useState } from 'react';
import { TL, adetliMi, eklenebilir, kalanRozeti, musaitMi, porsiyonYok, stokKalan, tukendiMi, grupSayisi, kuralYazisi, porsiyonBul, secimHatalari, seciliEkler, urunBirim, urunKalemi, tabakFiyat, tabakKalemi, tukenensiz, yanindaKahvaltiMi } from '../mantik';
import Kahvaltiliklar, { secimDegis } from '../parcalar/Kahvaltiliklar';
import { useSigdir } from '../sigdir';
import { git, geri } from '../yonlendirme';
import { EKLE, EKLENDI, sepeteGit, eklenince } from '../tablet';
import { FotoAd, FotoBuyuk, Gorsel, Ikon, NotPenceresi, Sayac, UrunAdi, adGorseldeMi } from '../parcalar/parcalar';

const HAP_RENK = ['#FDE9D6', '#E9F1DF', '#FCEFC9', '#F6DDD2', '#E6EEF6', '#F3E3EE'];

// Ürün sayfası: ekrana sığar, kaydırma yok.
export default function Urun({ menu, sepet, urunKey, porsiyonBaslangic, sepeteKoy, sepeteKoyKalem, sepetAdet }) {
  const u = menu?.urunler.find((x) => x.key === urunKey);
  const [porsiyon, setPorsiyon] = useState(() => {
    if (u?.porsiyonlar?.length) return porsiyonBul(u, porsiyonBaslangic) ? porsiyonBaslangic : u.porsiyonlar[0].key;
    // Tam porsiyon bittiyse az porsiyonla açılır
    return (porsiyonBaslangic === 'az' || porsiyonYok(u, 'tam')) && u?.azFiyat && !porsiyonYok(u, 'az') ? 'az' : 'tam';
  });
  const [secim, setSecim] = useState({});
  const [hatalar, setHatalar] = useState({});
  const gruplarRef = useRef({});
  const [adet, setAdet] = useState(1);
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [fotoAcik, setFotoAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);

  const sayfaRef = useRef(null);
  const yanVar = yanindaKahvaltiMi(menu, u);
  const [yanSecim, setYanSecim] = useState({});
  useSigdir(sayfaRef, !u || u.secenekler?.length > 0 || yanVar); // seçenek listesi uzun olan ürün kaydırılır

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
  const gruplar = u.secenekler || [];
  // Hızlı stok: seçili porsiyondan sepete en fazla kaç adet daha eklenebilir
  const enCok = Math.min(20, eklenebilir(sepet, u, porsiyon));
  const porsiyonBitti = porsiyonYok(u, porsiyon) || enCok <= 0;
  const musait = musaitMi(menu, u) && !porsiyonBitti;
  const adetli = adetliMi(u);
  const kalanAdet = stokKalan(u, porsiyon);
  const rozet = kalanRozeti(u);
  const ekToplam = seciliEkler(u, secim).reduce((t, e) => t + e.fiyat * e.adet, 0);
  const birim = urunBirim(u, porsiyon) + ekToplam;
  const yan = yanVar ? tukenensiz(menu.tabak, yanSecim) : {};
  const yanTutar = tabakFiyat(menu.tabak, yan);

  // Seçenek dokunuşu: tek seçimlik grupta (en çok 1) diğerinin yerine geçer; tekrar açıksa adet artar
  function secenekDegis(g, o, fark) {
    setHatalar((h) => { const y = { ...h }; delete y[g.id]; return y; });
    setSecim((s0) => {
      const mevcut = { ...(s0[g.id] || {}) };
      const simdiki = mevcut[o.id] || 0;
      let yeni = Math.max(0, simdiki + fark);
      if (!g.tekrar) yeni = Math.min(1, yeni);
      if (fark > 0 && g.max === 1 && !g.tekrar) return { ...s0, [g.id]: { [o.id]: 1 } };
      const toplam = Object.values(mevcut).reduce((t, a) => t + a, 0) - simdiki + yeni;
      if (fark > 0 && g.max > 0 && toplam > g.max) {
        setHatalar((h) => ({ ...h, [g.id]: `En çok ${g.max} seçebilirsiniz` }));
        return s0;
      }
      if (yeni) mevcut[o.id] = yeni; else delete mevcut[o.id];
      return { ...s0, [g.id]: mevcut };
    });
  }

  function ekle() {
    const h = secimHatalari(u, secim);
    if (Object.keys(h).length) {
      setHatalar(h);
      gruplarRef.current[Object.keys(h)[0]]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (gruplar.length) sepeteKoyKalem(urunKalemi(u, porsiyon, secim, adet, not));
    else sepeteKoy(u, porsiyon, adet, not);
    // Yanındakiler ayrı satır: omlet mutfaktan, kahvaltılıklar tezgahtan çıkar
    if (Object.keys(yan).length) sepeteKoyKalem({ ...tabakKalemi(menu.tabak, yan, ''), ad: 'Kahvaltı tabağı' });
    setEklendi(true);
    setTimeout(() => { eklenince(false); geri(); }, 650);
  }

  return (
    <div className={`urun-sayfa ${gruplar.length ? 'secenekli' : ''} ${yanVar ? 'yanli' : ''}`} ref={sayfaRef}>
      <div className="urun-foto-alan">
        <button type="button" className="urun-foto" onClick={() => setFotoAcik(true)} aria-label="Fotoğrafı büyüt">
          <Gorsel src={u.foto} ad={u.ad} />
          <FotoAd u={u} sayfa />
          {rozet && <span className={`adet-rozet buyuk ${adGorseldeMi(u) ? 'ust' : ''}`}>{rozet}</span>}
          <span className="buyut-ipucu"><Ikon ad="buyut" boyut={16} /> Büyüt</span>
        </button>
        <button type="button" className="yuzen-geri" onClick={geri}><Ikon ad="geri" /> Geri</button>
        {sepetAdet > 0 && (
          <button type="button" className="yuzen-sepet" onClick={() => sepeteGit()}>
            <Ikon ad="sepet" /> <span className="rozet">{sepetAdet}</span>
          </button>
        )}
      </div>

      {adetli && <p className="adet-gorsel-not">Görsel servis örneğidir, fiyat 1 adet içindir.</p>}
      <div className="urun-bilgi">
        <div className="urun-baslik">
          {adGorseldeMi(u) ? <span /> : <h1><UrunAdi ad={u.ad} /></h1>}
          <span className="urun-fiyat">{TL(birim)}{adetli && <small>/ adet</small>}</span>
        </div>
        {adetli && (
          <div className="adet-hesap"><span>{adet} adet × {TL(birim)}</span><b>{TL(birim * adet)}</b></div>
        )}
        {u.icerik && <p className="urun-icerik">{u.icerik}</p>}
        {u.malzemeler?.length > 0 && (
          <div className="haplar">
            {u.malzemeler.map((m, i) => <span key={m} className="hap" style={{ background: HAP_RENK[i % HAP_RENK.length] }}>{m}</span>)}
          </div>
        )}
        {(u.porsiyonlar?.length > 1 || u.azFiyat) && (
          <div className="porsiyon-sec" role="radiogroup" aria-label="Porsiyon">
            {(u.porsiyonlar?.length ? u.porsiyonlar.map((x) => [x.key, x.ad, x.fiyat]) : [['az', 'Az porsiyon', u.azFiyat], ['tam', 'Tam porsiyon', u.fiyat]]).map(([p, ad, f]) => (
              <button type="button" key={p} role="radio" aria-checked={porsiyon === p} className={`${porsiyon === p ? 'on' : ''} ${porsiyonYok(u, p) ? 'porsiyon-yok' : ''}`} disabled={porsiyonYok(u, p)} onClick={() => { setPorsiyon(p); setAdet(1); }}>
                <span>{ad}{!porsiyonYok(u, p) && stokKalan(u, p) != null && <i className="son-adet">Son {stokKalan(u, p)}</i>}</span><b>{porsiyonYok(u, p) ? 'Tükendi' : TL(f)}</b>
              </button>
            ))}
          </div>
        )}
        {gruplar.map((g) => {
          const n = grupSayisi(secim, g);
          return (
            <section key={g.id} ref={(el) => { gruplarRef.current[g.id] = el; }} className={`secenek-grup ${hatalar[g.id] ? 'hatali' : ''}`}>
              <h2>{g.ad} <small className={g.min > 0 ? 'zorunlu' : ''}>{kuralYazisi(g)}{n > 0 ? ` · ${n} seçildi` : ''}</small></h2>
              {hatalar[g.id] && <p className="secenek-hata">{hatalar[g.id]}</p>}
              <div className="secenek-liste">
                {g.secenekler.map((o) => {
                  const adetO = secim[g.id]?.[o.id] || 0;
                  return (
                    <div key={o.id} className={`secenek ${adetO ? 'on' : ''}`}>
                      <button type="button" className="secenek-ana" onClick={() => secenekDegis(g, o, adetO && !g.tekrar ? -1 : 1)} aria-pressed={adetO > 0}>
                        {o.foto && <span className="secenek-foto"><Gorsel src={o.foto} ad={o.ad} /></span>}
                        <span className="secenek-ad">{o.ad}<small>{o.fiyat > 0 ? `+${TL(o.fiyat)}` : 'Ücretsiz'}</small></span>
                        {!g.tekrar && <span className={`secenek-tik ${g.max === 1 ? 'yuvarlak' : ''}`}>{adetO ? <Ikon ad="tik" boyut={18} renk="#fff" /> : null}</span>}
                      </button>
                      {g.tekrar && (adetO > 0
                        ? <Sayac adet={adetO} onArti={() => secenekDegis(g, o, 1)} onEksi={() => secenekDegis(g, o, -1)} />
                        : <button type="button" className="secenek-arti" aria-label={`${o.ad} ekle`} onClick={() => secenekDegis(g, o, 1)}><Ikon ad="arti" renk="#fff" kalinlik={2.6} /></button>)}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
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
        {yanVar && (
          <section className="yan-kahvalti">
            <h2>Yanına ne alırsınız?</h2>
            <Kahvaltiliklar menu={menu} secim={yan} degis={(key, fark) => { if (!eklendi) setYanSecim((s) => secimDegis(s, key, fark)); }} />
          </section>
        )}
        {not && <p className="urun-not">Notun: {not}</p>}
      </div>

      <footer className="urun-alt">
        <div className="urun-alt-ust">
          <button type="button" className={`ikinci-dugme not-dugme ${not ? 'var' : ''}`} onClick={() => setNotAcik(true)}><Ikon ad="not" boyut={20} /> {not ? 'Notu düzenle' : 'Not ekle'}</button>
          {!rozet && kalanAdet != null && !porsiyonBitti && <span className="son-adet">Son {kalanAdet}</span>}
          <Sayac adet={adet} etiket={adetli ? 'adet' : ''} buyuk artiPasif={adet >= enCok} onArti={() => setAdet((a) => Math.max(1, Math.min(enCok, a + 1)))} onEksi={() => setAdet((a) => Math.max(1, a - 1))} />
        </div>
        <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''} ${musait ? '' : 'pasif'}`} onClick={ekle} disabled={eklendi || !musait}>
          {eklendi ? <><Ikon ad="tik" /> {EKLENDI}</> : !musait ? <>{tukendiMi(u) || porsiyonYok(u, porsiyon) ? 'Tükendi' : porsiyonBitti ? 'Sepetinde kalan adedin hepsi var' : 'Bugünün yemekleri henüz hazır değil'}</> : <>{EKLE} · {adetli ? `${adet} adet · ` : ''}{TL(birim * adet + yanTutar)}</>}
        </button>
      </footer>

      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik={`${u.ad} için not`} />
      <FotoBuyuk acik={fotoAcik} kapat={() => setFotoAcik(false)} src={u.foto} ad={u.ad} />
    </div>
  );
}
