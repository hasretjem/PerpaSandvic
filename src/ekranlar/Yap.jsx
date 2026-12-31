import { useEffect, useMemo, useRef, useState } from 'react';
import { TL, byoFiyat, byoKalemi, ekmekEklenebilir, ekmekKartlari, ekmekEngelli, sandvicKalemi, tukendiMi } from '../mantik';
import { useEkmekSayaci } from '../parcalar/EkmekSecici';
import EkmekDugmeleri from '../parcalar/EkmekDugmeleri';
import { git, geri } from '../yonlendirme';
import { EKLE, EKLENDI, TABLET, hipposKutulari, hipposSirala, eklenince } from '../tablet';
import { Ikon, NotPenceresi, SiparisBitir } from '../parcalar/parcalar';
import { SOS_NOTLARI } from '../tercih';
import MalzemeKart from '../parcalar/MalzemeKart';
import MalzemeListesi from '../parcalar/MalzemeListesi';
import SandvicYigin from '../parcalar/SandvicYigin';
import { KAYAN_CSS } from '../kayan';
import { ekmekKati, malzemeGorseli } from '../sandvic';

// Kendi sandviçini yap: Kahvaltı ve Sandviç'te aynı ekran. Üstte seçilen ekmekle yandan kesit sandviç:
// dokunulan malzeme düşüp yerine oturur, sepete eklenince sandviç sıkıca kapanır. Aşağı kaydırılınca sandviç
// ve ekmekler küçülerek kaybolur, yukarı dönünce büyür. Ekmek: boy + tür düğmeleri.
// Hazır sandviç (sablon: Ton Balıklı, tavuklular, Bal Kaymak): aynı ekran; içindekiler seçili açılır,
// fiyat sandviçin sabit fiyatı + eklenen ekstralar; çıkarılan malzeme fiyatı düşürmez, mutfağa nota yazılır (Hasret, 30 Aralık)
const sade = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function malzemeBul(ad, liste) {
  const a = sade(ad);
  const es = liste.find((m) => sade(m.ad) === a);
  if (es) return es;
  const kel = a.split(' ');
  return liste.find((m) => { const b = sade(m.ad).split(' '); return kel.every((w) => b.includes(w)) || b.every((w) => kel.includes(w)); }) || null;
}
export default function Yap({ menu, boyBaslangic, sepeteKoyByo, sepeteKoySandvic, sepet, sepetAdet, duzenle = null, sablon = null }) {
  const byo = menu?.byo;
  // Hazır sandviçin içindekiler: { byo anahtarı: adet } ve anahtar → listedeki adı
  const sablonEs = useMemo(() => {
    const secim = {};
    const ad = {};
    (sablon?.malzemeler || []).forEach((h) => {
      const m = malzemeBul(h, byo?.malzemeler || []);
      if (m) { secim[m.key] = 1; ad[m.key] = h; }
    });
    return { secim, ad };
  }, [sablon, byo]);
  // Tablet: siparişteki sandviç düzenleniyor; seçimleriyle açılır, kaydedince aynı satır güncellenir
  const eski = duzenle ? (sepet || []).find((x) => x.uid === duzenle && x.tip === 'byo') : null;
  const [ekmekKod, setEkmekKod] = useState(() => (eski ? ekmekKartlari(menu).find((k) => k.ekmekKey === eski.ekmek?.key && k.boy === eski.boy)?.kod || null : null));
  const [secim, setSecim] = useState(() => (eski ? Object.fromEntries((eski.malzemeler || []).map((m) => [m.key, m.adet])) : { ...sablonEs.secim }));
  const dokunuldu = useRef(false);
  useEffect(() => { if (sablon && !dokunuldu.current) setSecim({ ...sablonEs.secim }); }, [sablonEs]); // eslint-disable-line react-hooks/exhaustive-deps
  const [not, setNot] = useState(() => eski?.not || '');
  const [notAcik, setNotAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  const [kapali, setKapali] = useState(false);
  const [titre, setTitre] = useState(0);
  const sayfaRef = useRef(null);
  const kayanRef = useRef(null);
  // Sandviçin ve ekmeklerin küçülüp kaybolması stil.css'te kaydırmaya bağlı animasyon: telefon kendisi yürütür, bu kod çalışmaz.
  // Desteklemeyen eski tarayıcıda --p (0 → 1) buradan verilir; orada da yalnız transform değişir, sayfa yeniden dizilmez.
  const kare = useRef(0);
  const kaydir = KAYAN_CSS ? undefined : (e) => {
    const el = e.currentTarget;
    if (kare.current) return;
    kare.current = requestAnimationFrame(() => {
      kare.current = 0;
      const s = sayfaRef.current;
      if (!s) return;
      const h = s.querySelector('.sv-sahne')?.offsetHeight || 200;
      const oran = (x) => Math.max(0, Math.min(1, x)).toFixed(4);
      s.style.setProperty('--p', oran(el.scrollTop / h)); // sandviç
      s.style.setProperty('--q', oran((el.scrollTop - h * 0.3) / (h * 0.7 + 20))); // ekmekler
    });
  };

  // Sandviç sayfasındaki ekmek kartlarının aynısı (boy + ekmek tek seçimde), tek satırda
  const ekmekFiyat = (k) => byo?.ekmekler?.find((e) => e.key === k.ekmekKey)?.fiyat?.[k.boy];
  const kartlar = useMemo(() => (sablon ? ekmekKartlari(menu, sablon) : ekmekKartlari(menu).filter((k) => k.ekmekKey && ekmekFiyat(k) != null)), [menu, sablon]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tükenen ekmek seçilemez: seçili ekmek tükenirse seçim düşer
  useEkmekSayaci(kartlar);
  const musaitler = kartlar.filter((k) => !ekmekEngelli(k));
  // Ekmek seçili gelmez, müşteri / tezgahtar kendisi seçer (Hasret, 31 Aralık)
  const kart = musaitler.find((k) => k.kod === ekmekKod) || null;
  // Hippos'ta "N kaldı" verilen ekmek: sepettekiler düşülünce kalmadıysa bu ekmekle bir sandviç daha eklenemez
  const dolu = !!kart && ekmekEklenebilir(sepet, menu, kart) <= 0;
  const boy = kart?.boy || boyBaslangic || 'buyuk';
  const seciliEkmek = kart?.ekmekKey || null;
  const malzemeler = useMemo(() => hipposSirala((byo?.malzemeler || []).filter((m) => m.fiyat?.[boy] != null), menu, (m) => m.id?.[boy]), [byo, boy, menu]);
  // Bal Kaymak açılınca çikolata kasadaki ilk boş kutuya (mozzarellanın yanı) gelir; başka yerde o kutu boş kalır (Hasret, 30 Aralık)
  const balKaymak = !!sablon && /bal.*kaymak/i.test(sade(sablon.ad));
  const kutuMenu = useMemo(() => {
    const s = menu?.hipposSira;
    const cik = balKaymak && s && malzemeler.find((m) => /[çc]ikolata|[çc]okokrem/i.test(m.ad));
    if (!cik) return menu;
    // Mozzarellanın yanında köfte varsa (tablet) Bal Kaymak'ta yer değiştirirler: çikolata yanına, köfte çikolatanın yerine
    const kofte = malzemeler.find((m) => /k[öo]fte/i.test(m.ad) && s[m.id?.[boy]] != null);
    if (kofte) return { ...menu, hipposSira: { ...s, [cik.id[boy]]: s[kofte.id[boy]], [kofte.id[boy]]: s[cik.id[boy]] } };
    const dolu = new Set(malzemeler.filter((m) => m !== cik).map((m) => s[m.id?.[boy]]).filter((x) => x != null));
    let y = 0;
    while (dolu.has(y)) y += 1;
    return { ...menu, hipposSira: { ...s, [cik.id[boy]]: y } };
  }, [menu, malzemeler, balKaymak, boy]);
  const kutular = useMemo(() => hipposKutulari(malzemeler, kutuMenu, (m) => m.id?.[boy]), [malzemeler, boy, kutuMenu]);
  // Seçilmiş malzeme sonradan tükenirse seçimden çıkar
  const tukenenSecili = Object.keys(secim).filter((k) => tukendiMi(byo?.malzemeler?.find((m) => m.key === k)));
  useEffect(() => {
    if (tukenenSecili.length) setSecim((s) => { const y = { ...s }; tukenenSecili.forEach((k) => delete y[k]); return y; });
  }, [tukenenSecili.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  // Hazır sandviçte: içindekilerin üstüne eklenenler (ekstra) ve çıkarılanlar
  const ekstra = sablon ? Object.fromEntries(Object.entries(secim).map(([k, a]) => [k, a - (sablonEs.secim[k] || 0)]).filter(([, a]) => a > 0)) : {};
  const cikar = sablon ? Object.keys(sablonEs.secim).filter((k) => !secim[k]).map((k) => sablonEs.ad[k]) : [];
  const ekstraTutar = Object.entries(ekstra).reduce((t, [k, a]) => t + (Number(byo?.malzemeler?.find((m) => m.key === k)?.fiyat?.[boy]) || 0) * a, 0);
  const fiyat = sablon ? (Number(sablon.boylar?.[boy]?.fiyat) || 0) + ekstraTutar : byo ? byoFiyat(byo, boy, seciliEkmek, secim) : 0;
  const secilenler = Object.entries(secim).filter(([, a]) => a > 0);
  // Sitede boş ekmek sepete eklenemez (Hasret, 31 Aralık). İçindekileri listede olmayan hazır sandviç serbest; tezgah tableti aynen kalır
  const bos = !TABLET && !secilenler.length && (!sablon || Object.keys(sablonEs.secim).length > 0);
  const ekmek = useMemo(() => ekmekKati(kart), [kart?.boy, kart?.tur, kart?.kod]); // eslint-disable-line react-hooks/exhaustive-deps
  const yiginSecim = useMemo(() => secilenler.map(([key, adet]) => ({ key, adet, ad: byo?.malzemeler?.find((m) => m.key === key)?.ad })),
    [JSON.stringify(secim), byo]); // eslint-disable-line react-hooks/exhaustive-deps
  // Bu ekmeğin malzeme katlarını boşta önceden yükle: dokununca görsel hazır olsun
  useEffect(() => {
    if (!ekmek) return undefined;
    const t = setTimeout(() => malzemeler.forEach((m) => { const src = malzemeGorseli(m.ad, ekmek); if (src) new Image().src = src; }), 600);
    return () => clearTimeout(t);
  }, [ekmek, malzemeler]);

  // Ekmek seçilmeden malzemeye ya da düğmeye dokunuldu: başa kay, ekmekleri salla
  function ekmegeCagir() {
    kayanRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setTitre((t) => t + 1);
  }
  const ekmekBekliyor = !kart && !sablon && musaitler.length > 0;

  function degistir(key, fark) {
    if (eklendi) return;
    if (ekmekBekliyor && fark > 0) { ekmegeCagir(); return; }
    dokunuldu.current = true;
    setSecim((s) => {
      const yeni = Math.max(0, Math.min(5, (s[key] || 0) + fark));
      const kopya = { ...s, [key]: yeni };
      if (!yeni) delete kopya[key];
      return kopya;
    });
  }

  function ekle() {
    if (!kart) { ekmegeCagir(); return; }
    if (dolu || bos) return;
    if (sablon) {
      sepeteKoySandvic(sandvicKalemi(sablon, boy, {}, ekstra, byo, not, kart, cikar), 1);
      setEklendi(true);
      setKapali(true);
      setTimeout(() => { eklenince(false); geri(); }, TABLET ? 900 : 1300);
      return;
    }
    sepeteKoyByo({ ...byoKalemi(byo, boy, seciliEkmek, secim, not), ...(eski ? { uid: eski.uid } : {}) });
    setEklendi(true);
    setKapali(true);
    setTimeout(() => {
      setEklendi(false);
      setKapali(false);
      if (eski) { // siparişteki / sepetteki sandviç düzenlendi: geldiği yere dön
        if (TABLET) eklenince(); else geri();
        return;
      }
      // Aynı ekranda kalınır, sıradaki sandviç boş başlar
      setSecim({});
      setNot('');
      setEkmekKod(null);
      kayanRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 1700);
  }

  if (!byo) {
    return (
      <div className="yap-sayfa">
        <UstSatir sepetAdet={sepetAdet} baslik={sablon?.ad} />
        <div className="iskelet" style={{ margin: 16, flex: 1 }} />
      </div>
    );
  }

  return (
    <div className="yap-sayfa" ref={sayfaRef}>
      <UstSatir sepetAdet={sepetAdet} baslik={sablon?.ad} />

      <div className="yap-kayan" ref={kayanRef} onScroll={kaydir}>
        <div className="yap-ust">
          <SandvicYigin ekmek={ekmek} secim={yiginSecim} kapali={kapali} />
        </div>
        {/* Ekmek seçimi sayfayla birlikte yukarı kayıp gider, ekranda asılı kalmaz (Hasret, 31 Aralık).
            Tezgah tabletinde ekmek fotoğrafları yok: ekmek seçimi baştan ince şerit (fiyatsız) */}
        <div className={`yap-secim ${TABLET ? 'fotosuz' : 'yarimli'} ${titre ? 'titre' : ''}`} key={titre}>
          <EkmekDugmeleri kartlar={kartlar} secili={kart?.kod} sec={(k) => setEkmekKod(k.kod)} dolu={dolu && !eklendi} fotosuz={TABLET} {...(sablon && TABLET ? { fiyat: (k) => TL(sablon.boylar[k.boy].fiyat) } : {})} />
        </div>

        {/* Seçilenler artık sandviçte görünüyor; ekran okuyucu için yazılı özet */}
        <div className="gizli-yazi" aria-live="polite">
          {kart?.ad}{secilenler.length ? `: ${secilenler.map(([key, a]) => `${malzemeler.find((x) => x.key === key)?.ad || ''}${a > 1 ? ` ×${a}` : ''}`).join(', ')}` : ''}
        </div>

        <MalzemeListesi
          liste={malzemeler} kutular={kutular} bekliyor={ekmekBekliyor}
          kart={(m, i) => <MalzemeKart m={m} sira={i} tk={`${m.key}|${boy}`} adet={secim[m.key] || 0} fiyat={m.fiyat[boy]} degis={degistir} />}
        />
      </div>

      <footer className="yap-alt">
        {not && <p className="urun-not">Notun: {not}</p>}
        <div className="yap-alt-satir">
          <button type="button" className={`ikinci-dugme not-dugme ${not ? 'var' : ''}`} onClick={() => setNotAcik(true)}><Ikon ad="not" boyut={20} /> {not ? 'Not ✓' : 'Not ekle'}</button>
          <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : bos || !kart ? 'pasif' : ''}`} style={(bos || !kart) && !eklendi ? { color: '#3B2A20', opacity: 1 } : undefined} onClick={ekle} disabled={eklendi || !musaitler.length || dolu || (!!kart && (bos || !seciliEkmek))}>
            {eklendi ? <><Ikon ad="tik" /> {EKLENDI}</> : !musaitler.length && kartlar.length ? <>Ekmek tükendi</> : !kart ? <>Önce ekmek seçin</> : dolu ? <>Başka ekmek seçin</> : bos ? <>Malzeme seçin</> : <>{eski ? 'Kaydet' : EKLE} · {TL(fiyat)}</>}
          </button>
        </div>
      </footer>

      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik={sablon ? `${sablon.ad} için not` : 'Sandviçin için not'} hazir={balKaymak ? null : SOS_NOTLARI} />
    </div>
  );
}

function UstSatir({ sepetAdet, baslik }) {
  return (
    <header className="ust-serit">
      <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
      <h1>{baslik || 'Kendi sandviçini yap'}</h1>
      <div className="ust-sag">
        {sepetAdet > 0 && (
          <SiparisBitir adet={sepetAdet} />
        )}
      </div>
    </header>
  );
}
