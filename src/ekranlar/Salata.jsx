import { useMemo, useRef, useState } from 'react';
import { TL, musaitMi, eklenebilir, porsiyonYok, tukendiMi } from '../mantik';
import { UCRETSIZ, salataFiyat, salataKalemi, salataTabani, sosListe, ucretliListe } from '../salata';
import { git, geri } from '../yonlendirme';
import { Gorsel, Ikon, NotPenceresi } from '../parcalar/parcalar';

// Kendi salatanı yap: üstte kase (seçilenler içine oturur, kaydırınca küçülür ama kaybolmaz),
// altta boy → ücretsiz malzemeler → not → ücretli ekstralar → soslar → yanına iyi gider.
export default function Salata({ menu, sepet, boyBaslangic, sepeteKoyKalem, sepeteKoy, sepetAdet }) {
  const taban = salataTabani(menu);
  const [boy, setBoy] = useState(boyBaslangic === 'buyuk' ? 'buyuk' : 'kucuk');
  const [ucretsiz, setUcretsiz] = useState([]);
  const [ucretli, setUcretli] = useState([]);
  const [soslar, setSoslar] = useState([]);
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  const [kucuk, setKucuk] = useState(false);
  const kaydirRef = useRef(null);

  const ul = useMemo(() => ucretliListe(menu, boy), [menu, boy]);
  const sl = useMemo(() => sosListe(menu), [menu]);
  const secim = { boy, ucretsiz, ucretli: ucretli.filter((k) => ul.some((x) => x.key === k && !x.tukendi && !x.yakinda)), soslar };
  const fiyat = menu && taban ? salataFiyat(menu, secim) : 0;

  const cevir = (set, key) => set((l) => (l.includes(key) ? l.filter((x) => x !== key) : [...l, key]));

  // Kaseye oturan katmanlar: önce yeşillikler (ortada), sonra diğerleri çevrede
  const katmanlar = [
    ...UCRETSIZ.filter((m) => ucretsiz.includes(m.key)).map((m) => ({ key: m.key, src: m.kase, yesillik: m.yesillik })),
    ...secim.ucretli.map((k) => ul.find((x) => x.key === k)).filter(Boolean).map((x) => ({ key: x.key, src: x.kase || x.foto, menu: !String(x.kase || '').startsWith('/salata/') })),
  ];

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
      setUcretsiz([]); setUcretli([]); setSoslar([]); setNot('');
      kaydirRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 1300);
  }

  const ust = (
    <header className="ust-serit">
      <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
      <h1>Kendi salatanı yap</h1>
      <div className="ust-sag">
        {sepetAdet > 0 && (
          <button type="button" className="ust-sepet" onClick={() => git('/sepet')} aria-label="Sepete git">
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
  const ozet = [...UCRETSIZ.filter((m) => ucretsiz.includes(m.key)).map((m) => m.ad), ...secim.ucretli.map((k) => ul.find((x) => x.key === k)?.ad), ...soslar.map((k) => sl.find((x) => x.key === k)?.ad)].filter(Boolean);

  return (
    <div className="yap-sayfa salata-sayfa">
      {ust}

      <div className={`salata-kase-alan ${kucuk ? 'kucuk' : ''}`}>
        <Kase katmanlar={katmanlar} soslar={soslar.map((k) => sl.find((x) => x.key === k)).filter(Boolean)} />
        <div className="salata-kase-bilgi" aria-live="polite">
          <b>{boy === 'buyuk' ? 'Büyük kase' : 'Küçük kase'}</b>
          <span>{ozet.length ? ozet.join(', ') : 'Malzemelere dokun, kasene eklensin'}</span>
        </div>
      </div>

      <div className="salata-kaydir" ref={kaydirRef} onScroll={(e) => setKucuk(e.currentTarget.scrollTop > 24)}>
        <section className="salata-bolum">
          <h2>Kasenin boyu</h2>
          <div className="porsiyon-sec salata-boy">
            {['kucuk', 'buyuk'].filter((k) => boyFiyat(k) != null).map((k) => (
              <button type="button" key={k} className={boy === k ? 'on' : ''} onClick={() => setBoy(k)}>
                <b>{k === 'buyuk' ? 'Büyük kase' : 'Küçük kase'}</b>
                <span>{TL(boyFiyat(k))}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="salata-bolum" id="salata-malzemeler">
          <h2>Malzemelerini seç <small>Ücretsiz</small></h2>
          <div className="salata-izgara">
            {UCRETSIZ.map((m) => {
              const on = ucretsiz.includes(m.key);
              const foto = byoFoto(menu, m) || m.kase;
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
              const pasif = x.tukendi || x.yakinda;
              return (
                <button type="button" key={x.key} className={`salata-kart ${on ? 'secili' : ''} ${pasif ? 'pasif' : ''}`} disabled={pasif} onClick={() => cevir(setUcretli, x.key)} aria-pressed={on}>
                  <span className={`salata-kart-foto ${x.menu ? 'menu' : ''}`}>
                    <Gorsel src={x.foto} ad={x.ad} dekupe={String(x.foto || '').startsWith('/salata/')} />
                    {on && <span className="salata-tik"><Ikon ad="tik" boyut={18} renk="#fff" kalinlik={3} /></span>}
                  </span>
                  <span className="salata-kart-alt">
                    <b>{x.ad}</b>
                    <span className="salata-kart-fiyat">{x.tukendi ? 'Tükendi' : x.yakinda ? 'Yakında' : on ? <><Ikon ad="tik" boyut={16} /> Eklendi</> : <>+{TL(x.fiyat)}</>}</span>
                  </span>
                </button>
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
                  <span className="salata-yuvarlak-foto"><Gorsel src={s.kase} ad={s.ad} yuvarlak dekupe zemin="#F3F1EC" />{on && <span className="salata-tik"><Ikon ad="tik" boyut={16} renk="#fff" kalinlik={3} /></span>}</span>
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
                  <button type="button" key={u.key} className="salata-iyi-kart" disabled={kalan <= 0 || porsiyonYok(u, 'tam')} onClick={() => sepeteKoy(u, 'tam', 1)}>
                    <span className="salata-iyi-foto"><Gorsel src={u.foto} ad={u.ad} />{adet > 0 && <span className="salata-iyi-adet">{adet}</span>}</span>
                    <b>{u.ad}</b>
                    <small>{TL(u.fiyat)} <Ikon ad="arti" boyut={14} kalinlik={3} /></small>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <footer className="yap-alt">
        <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''} ${ucretsiz.length ? '' : 'pasif'}`} onClick={ekle} disabled={eklendi}>
          {eklendi ? <><Ikon ad="tik" /> Sepete eklendi</> : ucretsiz.length ? <>Sepete ekle · {TL(fiyat)}</> : <>Önce malzeme seç</>}
        </button>
      </footer>

      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik="Salatan için not" />
    </div>
  );
}

// Seçme dairesi için Kendi Sandviçini Yap'taki aynı malzemenin görseli (35–40° açılı) varsa o
function byoFoto(menu, m) {
  const x = (menu?.byo?.malzemeler || []).find((b) => b.foto && m.bul.test(b.ad || ''));
  return x?.foto || null;
}

// Kase: boş kase üstüne seçilen malzemeler katman katman oturur
const CEVRE = [[0, -24], [21, -12], [21, 12], [0, 24], [-21, 12], [-21, -12], [12, -21], [-12, 21], [24, 0], [-24, 0], [-12, -21], [12, 21]];
function Kase({ katmanlar, soslar }) {
  const yesil = katmanlar.filter((k) => k.yesillik);
  const diger = katmanlar.filter((k) => !k.yesillik);
  return (
    <div className="salata-kase" aria-hidden="true">
      <img className="salata-kase-bos" src="/salata/kase.webp" alt="" />
      <div className="salata-kase-ic">
        {yesil.map((k, i) => (
          <img key={k.key} className="salata-katman yesil" src={k.src} alt="" style={{ '--x': `${(i - (yesil.length - 1) / 2) * 9}%`, '--y': `${i % 2 ? 5 : -3}%`, '--b': '74%', '--d': `${i * 25 - 20}deg` }} />
        ))}
        {diger.map((k, i) => {
          const [x, y] = diger.length === 1 && !yesil.length ? [0, 0] : CEVRE[i % CEVRE.length];
          return <img key={k.key} className={`salata-katman ${k.menu ? 'menu' : ''}`} src={fotoKaynak(k.src)} alt="" style={{ '--x': `${x}%`, '--y': `${y}%`, '--b': diger.length > 6 ? '36%' : '42%', '--d': `${(i * 47) % 360}deg` }} />;
        })}
        {soslar.map((s, i) => <img key={s.key} className="salata-katman sos" src={s.kase} alt="" style={{ '--x': '0%', '--y': `${(i - (soslar.length - 1) / 2) * 6}%`, '--b': '86%', '--d': `${i * 35}deg` }} />)}
      </div>
    </div>
  );
}
const fotoKaynak = (f) => (!f ? '' : /^(https?:)?\/\//.test(f) || f.startsWith('/') ? f : `/foto/${f}`);
