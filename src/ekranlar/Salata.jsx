import { useMemo, useRef, useState } from 'react';
import { TL, musaitMi, eklenebilir, porsiyonYok, stokKullanimi, tukendiMi } from '../mantik';
import { katSirasi, salataFiyat, salataKalemi, salataTabani, sosListe, ucretliListe, ucretsizListe } from '../salata';
import { KAYAN_CSS } from '../kayan';
import { git, geri } from '../yonlendirme';
import { EKLE, EKLENDI, TABLET, sepeteGit, eklenince } from '../tablet';
import { Gorsel, Ikon, NotPenceresi } from '../parcalar/parcalar';

// Kendi salatanı yap: üstte kase (seçilenler içine oturur, kaydırınca küçülür ama kaybolmaz),
// altta boy → ücretsiz malzemeler → not → ücretli ekstralar → soslar → yanına iyi gider.
export default function Salata({ menu, sepet, boyBaslangic, sepeteKoyKalem, sepeteKoy, sepetAdet, azalt }) {
  const taban = salataTabani(menu);
  const [boy, setBoy] = useState(boyBaslangic === 'buyuk' ? 'buyuk' : 'kucuk');
  const [ucretsiz, setUcretsiz] = useState([]);
  const [ucretli, setUcretli] = useState([]);
  const [soslar, setSoslar] = useState([]);
  const [adetler, setAdetler] = useState({});
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  const kaydirRef = useRef(null);
  const govdeRef = useRef(null);
  // Aşağı kaydırdıkça kase küçülmeden dönerek yukarı çıkar ve yarısı görünür kalır (--p: 0 → 1)
  // Dönüş stil.css'te kaydırmaya bağlı animasyon; bu kod yalnız onu desteklemeyen eski tarayıcıda çalışır
  const kare = useRef(0);
  const kaydir = KAYAN_CSS ? undefined : (e) => {
    const el = e.currentTarget;
    if (kare.current) return;
    kare.current = requestAnimationFrame(() => {
      kare.current = 0;
      const g = govdeRef.current;
      const kase = g?.querySelector('.salata-kase');
      if (kase) g.style.setProperty('--p', Math.max(0, Math.min(1, el.scrollTop / (kase.offsetHeight / 2 + 8))).toFixed(4));
    });
  };

  const us = useMemo(() => ucretsizListe(menu), [menu]);
  const ul = useMemo(() => ucretliListe(menu, boy), [menu, boy]);
  const sl = useMemo(() => sosListe(menu), [menu]);
  // Hippos'ta "N adet kaldı" verilen ücretliler: sepetteki diğer salata/tabak/ürünlerde kullanılan düşülür
  const kalanOf = (x) => (x?.stok == null ? Infinity : Math.max(0, x.stok - stokKullanimi(sepet, { menuKey: x.menuKey, porsiyon: x.porsiyon, tabakKey: x.tabakKey })));
  const ustSinir = (x) => Math.min(5, kalanOf(x));
  const adetlerEtkin = Object.fromEntries(Object.entries(adetler).map(([k, v]) => [k, Math.min(v, Math.max(1, ustSinir(ul.find((x) => x.key === k))))]));
  const secim = { boy, ucretsiz, ucretli: ucretli.filter((k) => ul.some((x) => x.key === k && !x.tukendi && !x.yakinda && kalanOf(x) > 0)), soslar, adetler: adetlerEtkin };
  const fiyat = menu && taban ? salataFiyat(menu, secim) : 0;

  const cevir = (set, key) => set((l) => (l.includes(key) ? l.filter((x) => x !== key) : [...l, key]));

  // Kaseye oturan katmanlar: her malzemenin sabit katı var (alttan üste), seçim sırası değiştirmez
  const katmanlar = [
    ...us.filter((m) => ucretsiz.includes(m.key)).map((m) => ({ key: m.key, src: m.key === 'roka' && !ucretsiz.includes('kivircik') ? '/salata/kat-roka-taban.webp' : m.kat || m.kase || byoFoto(menu, m), tam: !!m.kat, sira: m.katSira })),
    ...secim.ucretli.map((k) => ul.find((x) => x.key === k)).filter(Boolean).map((x) => ({
      key: x.key, src: x.kat || x.kase || (x.salataKey ? null : x.foto), tam: !!x.kat, sira: x.katSira ?? katSirasi(x.key, x.ad),
      menu: !!x.menu && !String(x.kase || '').startsWith('/salata/'), kenar: !!x.kenarGorsel && (x.adetli || (x.menu && !x.kat)), yigin: !x.adetli, kenarSrc: x.kenarGorsel, kenarBoy: x.kenarBoy, adet: x.adetli ? adetlerEtkin[x.key] || 1 : 1,
    })),
    // Malzeme çoğalınca seçilen yeşilliğin birkaç yaprağı üstte de görünür (turşuların üstü, ücretlilerin altı)
    ...(ucretsiz.filter((k) => !us.find((m) => m.key === k)?.yesillik).length + secim.ucretli.length > 2
      ? ['kivircik', 'roka'].filter((k) => ucretsiz.includes(k)).map((k) => ({ key: `ust-${k}`, src: GK_UST(k), tam: true, sira: Math.max(...us.map((m) => m.katSira)) + 0.5 }))
      : []),
  ].filter((x) => x.src || x.kenar).sort((a, b) => a.sira - b.sira);
  const adetDegis = (key, fark) => setAdetler((a) => ({ ...a, [key]: Math.max(1, Math.min(5, (a[key] || 1) + fark)) }));
  // adetli (yumurta, köfte): karta her dokunuş bir adet ekler, sol üstteki − bir adet çıkarır, 1'de kaldırır
  const adetliEkle = (key) => {
    const sinir = ustSinir(ul.find((x) => x.key === key));
    if (sinir < 1) return;
    if (!ucretli.includes(key)) { setUcretli((l) => [...l, key]); setAdetler((a) => ({ ...a, [key]: 1 })); }
    else if ((adetlerEtkin[key] || 1) < sinir) setAdetler((a) => ({ ...a, [key]: (adetlerEtkin[key] || 1) + 1 }));
  };
  const adetliAzalt = (key) => {
    const v = adetlerEtkin[key] || 1;
    if (v <= 1) { setUcretli((l) => l.filter((x) => x !== key)); setAdetler((a) => ({ ...a, [key]: 1 })); }
    else setAdetler((a) => ({ ...a, [key]: v - 1 }));
  };

  // "Yanına iyi gider": Sade Salata'ya Hippos'ta seçilenler, yoksa içecek ve tatlılar (3'lü 2 satır)
  const iyiler = useMemo(() => {
    if (!menu) return [];
    const secili = (taban?.iyiGider || []).map((k) => menu.urunler.find((x) => x.key === k)).filter(Boolean);
    const uygun = (u) => !u.porsiyonlar?.length && !u.secenekler?.length && u.foto && musaitMi(menu, u) && !secili.includes(u);
    const tatli = menu.urunler.filter((u) => (u.kat === 'tatli' || u.alt === 'tatli') && uygun(u)).slice(0, 2);
    const icecek = menu.urunler.filter((u) => u.kat === 'icecek' && uygun(u));
    return [...secili.filter((u) => musaitMi(menu, u)), ...tatli, ...icecek].slice(0, 6);
  }, [menu, taban]);

  function ekle() {
    if (!ucretsiz.length) {
      kaydirRef.current?.querySelector('#salata-malzemeler')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    sepeteKoyKalem(salataKalemi(menu, secim, not));
    setEklendi(true);
    setTimeout(() => {
      setEklendi(false);
      setUcretsiz([]); setUcretli([]); setSoslar([]); setAdetler({}); setNot('');
      kaydirRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      eklenince();
    }, TABLET ? 700 : 1300);
  }

  const ust = (
    <header className="ust-serit">
      <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
      <h1>Kendi salatanı yap</h1>
      <div className="ust-sag">
        {sepetAdet > 0 && (
          <button type="button" className="ust-sepet" onClick={() => sepeteGit()} aria-label="Sepete git">
            <Ikon ad="sepet" /><span className="rozet">{sepetAdet}</span>
          </button>
        )}
      </div>
    </header>
  );

  if (!menu) return <div className="yap-sayfa">{ust}<div className="iskelet" style={{ margin: 16, flex: 1 }} /></div>;
  if (!taban || tukendiMi(taban)) {
    return (
      <div className="yap-sayfa">
        {ust}
        <div className="bos-sayfa" style={{ padding: 24, textAlign: 'center' }}>
          <p>{taban ? 'Salatalarımız bugünlük tükendi 🙏' : 'Kendi salatanı yap şu an kapalı.'}</p>
          <button type="button" className="ana-dugme" onClick={() => git('/menu')}>Menüye dön</button>
        </div>
      </div>
    );
  }

  const boyFiyat = (k) => taban.porsiyonlar.find((x) => x.key === k)?.fiyat;
  const ozet = [...us.filter((m) => ucretsiz.includes(m.key)).map((m) => m.ad), ...secim.ucretli.map((k) => { const x = ul.find((y) => y.key === k); return x && (x.adetli && (adetlerEtkin[k] || 1) > 1 ? `${adetlerEtkin[k]} ${x.ad}` : x.ad); }), ...soslar.map((k) => sl.find((x) => x.key === k)?.ad)].filter(Boolean);

  return (
    <div className="yap-sayfa salata-sayfa">
      {ust}

      <div className="salata-govde" ref={govdeRef}>
      <div className="salata-kase-alan">
        <Kase katmanlar={katmanlar} soslar={soslar.map((k) => sl.find((x) => x.key === k)).filter(Boolean)} />
        <div className="gizli-yazi" aria-live="polite">{boy === 'buyuk' ? 'Büyük Kase' : 'Küçük Kase'}{ozet.length ? `: ${ozet.join(', ')}` : ''}</div>
      </div>

      <div className="salata-kaydir" ref={kaydirRef} onScroll={kaydir}>
        <section className="salata-bolum">
          <h2>Kasenin boyu</h2>
          <div className="porsiyon-sec salata-boy">
            {['kucuk', 'buyuk'].filter((k) => boyFiyat(k) != null).map((k) => (
              <button type="button" key={k} className={boy === k ? 'on' : ''} onClick={() => setBoy(k)}>
                <b>{k === 'buyuk' ? 'Büyük Kase' : 'Küçük Kase'}</b>
                <span>{TL(boyFiyat(k))}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="salata-bolum" id="salata-malzemeler">
          <h2>Malzemelerini seç <small>Ücretsiz</small></h2>
          <div className="salata-izgara">
            {us.map((m) => {
              const on = ucretsiz.includes(m.key);
              const foto = m.secim || byoFoto(menu, m) || m.kase;
              return (
                <button type="button" key={m.key} className={`salata-yuvarlak ${on ? 'secili' : ''}`} onClick={() => cevir(setUcretsiz, m.key)} aria-pressed={on}>
                  <span className="salata-yuvarlak-foto">
                    <Gorsel src={foto} ad={m.ad} yuvarlak dekupe zemin="#F3F1EC" />
                    {on && <span className="salata-tik"><Ikon ad="tik" boyut={16} renk="#fff" kalinlik={3} /></span>}
                  </span>
                  <span className="salata-isim">{m.ad}</span>
                </button>
              );
            })}
          </div>
          <button type="button" className="salata-not" onClick={() => setNotAcik(true)}>
            <Ikon ad="not" boyut={20} />
            <span>{not ? <>Notun: <b>{not}</b></> : <>Notun var mı? <small>Örn. roka az olsun</small></>}</span>
          </button>
        </section>

        <section className="salata-bolum">
          <h2>Lezzetini artır</h2>
          <div className="salata-kartlar">
            {ul.map((x) => {
              const on = secim.ucretli.includes(x.key);
              const kalan = kalanOf(x);
              const bitti = x.tukendi || kalan <= 0;
              const pasif = bitti || x.yakinda;
              return (
                <div key={x.key} className="salata-kart-sar">
                <button type="button" className={`salata-kart ${on ? 'secili' : ''} ${pasif ? 'pasif' : ''}`} disabled={pasif} onClick={() => (x.adetli ? adetliEkle(x.key) : cevir(setUcretli, x.key))} aria-pressed={on} aria-label={x.adetli ? `${x.ad} ekle` : undefined}>
                  <span className={`salata-kart-foto ${x.menu ? 'menu' : ''}`}>
                    <Gorsel src={x.foto} ad={x.ad} dekupe={String(x.foto || '').startsWith('/salata/')} />
                    {!bitti && Number.isFinite(kalan) && <span className="salata-son-adet">Son {kalan}</span>}
                    {on && (x.adetli ? <span className="salata-iyi-adet salata-kart-sayi">{adetlerEtkin[x.key] || 1}</span> : <span className="salata-tik"><Ikon ad="tik" boyut={18} renk="#fff" kalinlik={3} /></span>)}
                  </span>
                  <span className="salata-kart-alt">
                    <b>{x.ad}</b>
                    <span className="salata-kart-fiyat">{bitti ? 'Tükendi' : x.yakinda ? 'Yakında' : on && x.adetli ? <>{adetlerEtkin[x.key] || 1} adet · +{TL(x.fiyat * (adetlerEtkin[x.key] || 1))}</> : on ? <><Ikon ad="tik" boyut={16} /> Eklendi</> : <>+{TL(x.fiyat)}{x.adetli ? ' / adet' : ''}</>}</span>
                  </span>
                </button>
                {on && x.adetli && (
                  <button type="button" className="salata-iyi-eksi salata-kart-eksi" onClick={() => adetliAzalt(x.key)} aria-label={`${x.ad} çıkar`}><Ikon ad="eksi" boyut={18} renk="#fff" kalinlik={3} /></button>
                )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="salata-bolum">
          <h2>Sosunu seç</h2>
          <div className="salata-izgara">
            {sl.map((s) => {
              const on = soslar.includes(s.key);
              return (
                <button type="button" key={s.key} className={`salata-yuvarlak sos ${on ? 'secili' : ''}`} onClick={() => cevir(setSoslar, s.key)} aria-pressed={on}>
                  <span className="salata-yuvarlak-foto"><Gorsel src={s.secim || s.kase} ad={s.ad} yuvarlak dekupe zemin="#F3F1EC" />{on && <span className="salata-tik"><Ikon ad="tik" boyut={16} renk="#fff" kalinlik={3} /></span>}</span>
                  <span className="salata-isim">{s.ad}</span>
                  <span className="salata-fiyat">{s.fiyat ? `+${TL(s.fiyat)}` : 'Ücretsiz'}</span>
                </button>
              );
            })}
          </div>
        </section>

        {iyiler.length > 0 && (
          <section className="salata-bolum">
            <h2>Yanına iyi gider</h2>
            <div className="salata-iyi">
              {iyiler.map((u) => {
                const kalan = eklenebilir(sepet, u, 'tam');
                const adet = sepet.filter((k) => k.tip === 'urun' && k.key === u.key).reduce((t, k) => t + k.adet, 0);
                return (
                  <div key={u.key} className={`salata-iyi-sar ${adet > 0 ? 'secili' : ''}`}>
                    <button type="button" className="salata-iyi-kart" disabled={kalan <= 0 || porsiyonYok(u, 'tam')} onClick={() => sepeteKoy(u, 'tam', 1)} aria-label={`${u.ad} ekle`}>
                      <span className="salata-iyi-foto"><Gorsel src={u.foto} ad={u.ad} />{adet > 0 && <span className="salata-iyi-adet">{adet}</span>}</span>
                      <b>{u.ad}</b>
                      <small>{TL(u.fiyat)} <Ikon ad="arti" boyut={14} kalinlik={3} /></small>
                    </button>
                    {adet > 0 && azalt && (
                      <button type="button" className="salata-iyi-eksi" onClick={() => azalt(u.key, 'tam')} aria-label={`${u.ad} çıkar`}><Ikon ad="eksi" boyut={18} renk="#fff" kalinlik={3} /></button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
      </div>

      <footer className="yap-alt">
        <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''} ${ucretsiz.length ? '' : 'pasif'}`} onClick={ekle} disabled={eklendi}>
          {eklendi ? <><Ikon ad="tik" /> {EKLENDI}</> : ucretsiz.length ? <>{EKLE} · {TL(fiyat)}</> : <>Önce malzeme seç</>}
        </button>
      </footer>

      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik="Salatan için not" />
    </div>
  );
}

// Seçme dairesi için Kendi Sandviçini Yap'taki aynı malzemenin görseli (35–40° açılı) varsa o
function byoFoto(menu, m) {
  if (!m.bul) return null;
  const x = (menu?.byo?.malzemeler || []).find((b) => b.foto && m.bul.test(b.ad || ''));
  return x?.foto || null;
}

// Kase: boş kase üstüne seçilenler sabit sırayla kat kat biner. Kat görseli olan malzeme kasenin tamamına serilir;
// henüz kat görseli olmayan eski yığın görselle çevreye oturur; köfte (adetli) kenara, her adet ayrı.
const CEVRE = [[0, -24], [21, -12], [21, 12], [0, 24], [-21, 12], [-21, -12], [12, -21], [-12, 21], [24, 0], [-24, 0], [-12, -21], [12, 21]];
const GK_UST = (k) => `/salata/kat-ust-${k}.webp?v=1`;
// Adetli parçaların yuvaları, kasenin ön yarısında (x %, y %, dönüş): yarım kasede de görünür kalırlar
const KENAR = [[50, 74, 0], [28, 64, 20], [72, 64, -20], [37, 84, 8], [63, 84, -8]];
// Az porsiyonlu menü yemeği (pancar gibi) kasenin köşesine dökülmüş tek yığın olur, adetlilerin altında kalır;
// yığın varken adetliler sağa kayar.
const YIGIN = [[30, 70, -12], [70, 72, 12]];
const KENAR_YIGINLI = [[64, 74, -8], [74, 58, -22], [52, 86, 6]];
function Kase({ katmanlar, soslar }) {
  let c = 0;
  let k = 0;
  let y = 0;
  const yiginSay = katmanlar.filter((x) => !x.tam && !x.kenar).length;
  const yiginli = katmanlar.filter((x) => x.kenar && x.yigin).length;
  const yuvalar = yiginli === 1 ? KENAR_YIGINLI : KENAR;
  return (
    <div className="salata-kase" aria-hidden="true">
      <img className="salata-kase-bos" src="/salata/kase.webp?v=2" alt="" />
      <div className="salata-kase-ic">
        {katmanlar.map((x, z) => {
          if (x.tam) return <img key={x.key} className="salata-katman tam" src={x.src} alt="" style={{ zIndex: z + 1 }} />;
          if (x.kenar && x.yigin) {
            const [kx, ky, kd] = YIGIN[y++ % YIGIN.length];
            return (
              <div key={x.key} className="salata-kenar-yer" style={{ zIndex: 50 + z }}>
                <img className="salata-kenar-parca" src={fotoKaynak(x.kenarSrc || x.src)} alt="" style={{ left: `${kx}%`, top: `${ky}%`, width: `${x.kenarBoy || 46}%`, '--d': `${kd}deg` }} />
              </div>
            );
          }
          if (x.kenar) {
            return Array.from({ length: x.adet }).map((_, i) => {
              const [kx, ky, kd] = yuvalar[k++ % yuvalar.length];
              return (
                <div key={`${x.key}-${i}`} className="salata-kenar-yer" style={{ zIndex: 70 + z + Math.round(ky / 10) }}>
                  <img className="salata-kenar-parca" src={fotoKaynak(x.kenarSrc || x.src)} alt="" style={{ left: `${kx}%`, top: `${ky}%`, width: `${x.kenarBoy || 36}%`, '--d': `${kd}deg` }} />
                </div>
              );
            });
          }
          const [px, py] = yiginSay === 1 ? [0, 0] : CEVRE[c++ % CEVRE.length];
          return <img key={x.key} className={`salata-katman ${x.menu ? 'menu' : ''}`} src={fotoKaynak(x.src)} alt="" style={{ zIndex: z + 1, '--x': `${px}%`, '--y': `${py}%`, '--b': yiginSay > 6 ? '36%' : '42%', '--d': '0deg' }} />;
        })}
        <div className="salata-isik" />
        {soslar.length > 0 && <div className="salata-parlak" />}
        {soslar.map((s, i) => <img key={s.key} className="salata-katman sos" src={s.kase} alt="" style={{ '--x': '0%', '--y': `${(i - (soslar.length - 1) / 2) * 6}%`, '--b': '86%', '--d': `${i * 35}deg` }} />)}
      </div>
    </div>
  );
}
const fotoKaynak = (f) => (!f ? '' : /^(https?:)?\/\//.test(f) || f.startsWith('/') ? f : `/foto/${f}`);
