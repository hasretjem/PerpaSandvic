import { useEffect, useMemo, useRef, useState } from 'react';
import { TL, adetliMi, eklenebilir, ekmekEngelli, ekmekKartlari, ekmekYokMu, kalanRozeti, porsiyonAnahtarlari, porsiyonYok, sepettekiAdet, sicakHazirMi, sicakYokGunu, stokKalan, tukendiMi, urunSepetAdedi } from '../mantik';
import { SITE } from '../ayarlar';
import { salataTabani } from '../salata';
import { git, geri } from '../yonlendirme';
import { TABLET } from '../tablet';
import { FotoAd, Gorsel, Ikon, SepetDugmesi, Sayac, Yukleniyor, adGorseldeMi, fotoYolu, UrunAdi } from '../parcalar/parcalar';

// Menü: üstte ana kategori şeridi, altında alt kategori hapları. Aşağı kaydırılır.
function ortala(kap) {
  const el = kap?.querySelector('.on');
  if (!kap || !el) return;
  const hedef = el.offsetLeft - (kap.clientWidth - el.offsetWidth) / 2;
  kap.scrollTo({ left: Math.max(0, hedef), behavior: 'smooth' });
}

export default function Menu({ menu, katKey, sepet, ekle, azalt, sepetAdet, sepetTutar, sepeteKoyKalem, genis = false }) {
  const kategoriler = menu?.kategoriler || [];
  const kat = kategoriler.find((k) => k.key === katKey) || kategoriler[0];
  const [aktifAlt, setAktifAlt] = useState(null);
  const serit = useRef(null);
  const altSerit = useRef(null);
  const bolumler = useRef({});
  const dokunma = useRef(null);

  const sicakBekliyor = kat?.key === 'sicak' && !!menu && !sicakHazirMi(menu);
  const gruplar = useMemo(() => {
    if (!kat || !menu) return [];
    if (kat.key === 'sicak' && !sicakHazirMi(menu)) return [];
    const urunler = menu.urunler.filter((u) => u.kat === kat.key);
    const altlar = kat.altlar?.length ? kat.altlar : [{ key: '_', ad: '' }];
    return altlar
      .map((a) => ({ ...a, urunler: a.key === 'yap' ? [] : urunler
        .filter((u) => (altlar.length === 1 && a.key === '_') || u.alt === a.key)
        // Tükenenler kendi alt kategorisinin sonuna
        .map((u, i) => [u, i]).sort((x, y) => (!TABLET && hepsiYok(x[0]) - hepsiYok(y[0])) || x[1] - y[1]).map(([u]) => u) }))
      .filter((g) => g.key === 'yap' || g.urunler.length > 0);
  }, [kat, menu]);

  // Seçili kategori şeritte görünür olsun (sayfa aşağı-yukarı oynamadan, sadece şerit yana kayar)
  useEffect(() => {
    ortala(serit.current);
    setAktifAlt(gruplar[0]?.key || null);
  }, [kat?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { ortala(altSerit.current); }, [aktifAlt]);

  // Kaydırdıkça hangi alt bölümdeyiz
  useEffect(() => {
    const gozcu = new IntersectionObserver((girdiler) => {
      const gorunen = girdiler.filter((g) => g.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (gorunen) setAktifAlt(gorunen.target.dataset.alt);
    }, { rootMargin: '-100px 0px -60% 0px' });
    Object.values(bolumler.current).forEach((el) => el && gozcu.observe(el));
    return () => gozcu.disconnect();
  }, [gruplar]);

  function altaGit(key) {
    setAktifAlt(key);
    bolumler.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Sağa/sola kaydırarak kategori değiştirme
  function dokunBasla(e) {
    const t = e.touches[0];
    dokunma.current = { x: t.clientX, y: t.clientY };
  }
  function dokunBitir(e) {
    const b = dokunma.current;
    dokunma.current = null;
    if (!b) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - b.x;
    const dy = t.clientY - b.y;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 45) return;
    const i = kategoriler.findIndex((k) => k.key === kat.key);
    const j = dx < 0 ? i + 1 : i - 1;
    if (j >= 0 && j < kategoriler.length) git(`/menu/${kategoriler[j].key}`, { degistir: true });
  }

  return (
    <div className="menu-sayfa">
      <div className="menu-yapiskan">
        {/* "Menü" başlık satırı yok: Geri oku kategori şeridinin başında (daha çok ürün görünsün) */}
        <div className="menu-ust">
          <button type="button" className="menu-geri" onClick={geri} aria-label="Geri"><Ikon ad="geri" /></button>
          <nav className="kat-serit" ref={serit} aria-label="Kategoriler">
            {kategoriler.map((k) => (
              <button type="button" key={k.key} className={k.key === kat?.key ? 'on' : ''} onClick={() => git(`/menu/${k.key}`, { degistir: true })}>{k.ad}</button>
            ))}
          </nav>
        </div>
        {gruplar.length > 1 && (
          <nav className="alt-serit" ref={altSerit} aria-label="Alt kategoriler">
            {gruplar.map((g) => (
              <button type="button" key={g.key} className={aktifAlt === g.key ? 'on' : ''} onClick={() => altaGit(g.key)}>{g.ad}</button>
            ))}
          </nav>
        )}
      </div>

      <main className="menu-icerik" onTouchStart={dokunBasla} onTouchEnd={dokunBitir}>
        {!menu && <Yukleniyor satir={6} />}
        {kat?.key === 'salata' && salataTabani(menu) && !tukendiMi(salataTabani(menu)) && (
          <section className="menu-bolum"><SalataYapKarti menu={menu} /></section>
        )}
        {gruplar.map((g) => (
          <section key={g.key} className="menu-bolum" data-alt={g.key} ref={(el) => { bolumler.current[g.key] = el; }}>
            {/* "Kendi … Yap" adı zaten alt kategori hapında yazıyor; altta bir daha başlık yok */}
            {g.ad && g.key !== 'yap' && <h2>{g.ad}</h2>}
            {g.key === 'yap' ? (
              <YapKarti tabak={kat.key === 'kahvalti'} menu={menu} />
            ) : g.urunler[0]?.tip === 'sandvic' ? (
              <div className="urun-izgara">
                {g.urunler.map((u) => <SandvicKarti key={u.key} u={u} sepet={sepet} menu={menu} genis={genis} />)}
              </div>
            ) : g.urunler[0]?.tip === 'yemek' && (kat?.key === 'salata' || (TABLET && kat?.key !== 'sicak')) ? (
              // Salatalar: sandviçteki gibi 2 sütun, büyük fotoğraf, altında küçük/büyük düğmeleri (tablette sıcak yemek dışında hepsi böyle, 3 sütun)
              <div className="urun-izgara">
                {g.urunler.map((u) => <YemekSatiri key={u.key} u={u} sepet={sepet} ekle={ekle} azalt={azalt} kart />)}
              </div>
            ) : g.urunler[0]?.tip === 'yemek' ? (
              <div className="yemek-liste">
                {g.urunler.map((u) => <YemekSatiri key={u.key} u={u} sepet={sepet} ekle={ekle} azalt={azalt} tasan={kat?.key === 'sicak'} />)}
              </div>
            ) : (
              <div className="urun-izgara">
                {g.urunler.map((u) => <UrunKarti key={u.key} u={u} sepet={sepet} ekle={ekle} azalt={azalt} />)}
              </div>
            )}
          </section>
        ))}
        {sicakBekliyor && sicakYokGunu(menu) && (
          <div className="sicak-bekliyor">
            <span className="sicak-bekliyor-ikon" aria-hidden="true">🍲</span>
            <h2>Hafta sonu sıcak yemek çıkmıyor</h2>
            <p>Pazartesi bekleriz. Bugün bunlar var:</p>
            <div className="sicak-yok-dugmeler">
              {['sandvic', 'kahvalti', 'salata'].map((k) => menu.kategoriler.find((x) => x.key === k)).filter(Boolean).map((k) => (
                <button key={k.key} type="button" onClick={() => git(`/menu/${k.key}`)}>{k.ad}</button>
              ))}
            </div>
          </div>
        )}
        {sicakBekliyor && !sicakYokGunu(menu) && (
          <div className="sicak-bekliyor">
            <span className="sicak-bekliyor-ikon" aria-hidden="true">🍲</span>
            <h2>Bugünün yemekleri hazırlanıyor</h2>
            <p>Saat {SITE.yemekSaati || '10:00'} gibi tekrar bakabilirsiniz :)</p>
            <p className="kucuk">Bu arada sandviç ve kahvaltılarımız hazır.</p>
          </div>
        )}
        {menu && !sicakBekliyor && gruplar.length === 0 && <p className="bos-yazi">Bu kategoride şu an ürün yok.</p>}
        <div className="alt-bosluk" />
      </main>

      <SepetDugmesi adet={sepetAdet} toplam={sepetTutar} />
    </div>
  );
}

// "Kendi … yap" kartı: menüdeki diğer kartlar gibi beyaz; fotoğraf alanında kısa video (Site Ayarları'ndan
// kısaltılıp konumlandırılır). Kategoriye her gelişte bir kez oynar, son karede durur.
const YAP_VIDEO_VARSAYILAN = { sandvic: { video: '/video/sandvic-yap.mp4', bas: 1, bit: 7.6, olcek: 1, x: 0, y: 0 } };
function YapKarti({ tabak, menu }) {
  const tur = tabak ? 'tabak' : 'sandvic';
  const ayar = menu?.yapKartlari?.[tur] || YAP_VIDEO_VARSAYILAN[tur] || null;
  const ac = () => git(tabak ? '/tabak' : '/yap/buyuk');
  return (
    // Kartın neresine dokunulursa dokunulsun (video, yazı, düğme) yapma sayfası açılır
    <button type="button" className="yap-kart2" onClick={ac}>
      <span className="yap-kart2-medya">
        {/* key: Kahvaltı ↔ Sandviç geçişinde video bileşeni yeniden kurulsun; yoksa "oynadı" bilgisi
            önceki kategoriden kalır ve yeni video ilk karede donar */}
        {ayar?.video ? <YapVideo key={`${tur}:${ayar.video}`} ayar={ayar} /> : <span className="yap-kart2-ikon"><Ikon ad="sandvic" boyut={46} renk="#9E2A2B" kalinlik={1.6} /></span>}
      </span>
      <span className="yap-kart2-alt">
        <b>{tabak ? 'Kendi tabağını yap' : 'Kendi sandviçini yap'}</b>
        <small>{tabak ? 'Peynirden zeytine, sevdiklerini seç' : 'Ekmeğini seç, malzemelerini ekle'}</small>
        <span className="yap-kart2-basla">Başla <Ikon ad="sag" boyut={20} renk="#fff" /></span>
      </span>
    </button>
  );
}

// "Kendi salatanı yap" kartı (Salatalar'ın en üstünde): Hippos › Kendi Yap Kartları'ndan video yüklenmişse
// Sandviç/Kahvaltı'daki gibi bir kez oynar; yoksa kasede birkaç malzeme
function SalataYapKarti({ menu }) {
  const ayar = menu?.yapKartlari?.salata;
  const katman = (ad, x, y, b) => <img key={ad} src={`/salata/${ad}.webp?v=2`} alt="" className="salata-kart-katman" style={{ left: `${x}%`, top: `${y}%`, width: `${b}%` }} />;
  return (
    <button type="button" className="yap-kart2" onClick={() => git('/salata/kucuk')}>
      {ayar?.video ? (
        <span className="yap-kart2-medya"><YapVideo key={`salata:${ayar.video}`} ayar={ayar} /></span>
      ) : (
      <span className="yap-kart2-medya salata-kart-medya">
        <span className="salata-kart-kase">
          <img src="/salata/kase.webp?v=2" alt="" className="salata-kart-bos" />
          {['kat-kivircik', 'kat-roka', 'kat-lahana', 'kat-havuc', 'kat-misir', 'kat-ton'].map((ad) => katman(ad, 13.5, 13.5, 73))}
          {katman('sos-hardal', 20, 22, 60)}
        </span>
      </span>
      )}
      <span className="yap-kart2-alt">
        <b>Kendi salatanı yap</b>
        <small>Kaseni seç, sevdiklerine dokun</small>
        <span className="yap-kart2-basla">Başla <Ikon ad="sag" boyut={20} renk="#fff" /></span>
      </span>
    </button>
  );
}

function YapVideo({ ayar }) {
  const kutu = useRef(null);
  const v = useRef(null);
  const oynadi = useRef(false);
  const bas = Math.max(0, Number(ayar.bas) || 0);
  const bit = Number(ayar.bit) > bas ? Number(ayar.bit) : null;
  const azHareket = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Son kareyi göster ve orada bırak (video bitince, oynatılamazsa ya da hareket azaltılmışsa)
  const sonKare = () => {
    const el = v.current;
    if (!el) return;
    el.pause();
    const t = bit ?? Math.max(0, (el.duration || 0) - 0.05);
    if (Math.abs(el.currentTime - t) > 0.05) el.currentTime = t;
  };
  const oynat = () => {
    const el = v.current;
    if (!el) return;
    oynadi.current = true;
    if (azHareket) { sonKare(); return; }
    el.currentTime = bas;
    const p = el.play();
    // Telefon otomatik oynatmayı engellerse (düşük güç modu vb.) boş ekmekte kalmasın: son kare görünsün
    if (p && p.catch) p.catch(() => sonKare());
  };
  useEffect(() => {
    const el = kutu.current;
    if (!el || !('IntersectionObserver' in window)) { oynat(); return undefined; }
    // Sayfa açılınca, kart ilk kez ekrana girdiğinde bir kez oynar; sonra son karede kalır (dokununca yeniden)
    const io = new IntersectionObserver(([g]) => {
      if (g.isIntersecting && !oynadi.current) { oynat(); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ayar.video, bas, bit]);
  const zaman = () => {
    const el = v.current;
    if (el && bit != null && el.currentTime >= bit - 0.06) sonKare();
  };
  // timeupdate seyrek gelir; oynarken her karede bitişi kontrol et ki tam istenen karede dursun
  const izle = () => {
    const el = v.current;
    if (!el || el.paused) return;
    if (bit != null && el.currentTime >= bit - 0.03) { sonKare(); return; }
    requestAnimationFrame(izle);
  };
  const olcek = Number(ayar.olcek) || 1;
  return (
    <span ref={kutu} className="yap-video">
      <video
        ref={v}
        src={`${fotoYolu(ayar.video)}#t=${bas}`}
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        onTimeUpdate={zaman}
        onEnded={sonKare}
        onPlay={() => requestAnimationFrame(izle)}
        onPause={() => { const el = v.current; if (el && bit != null && el.currentTime > bit) el.currentTime = bit; }}
        style={{ width: `${olcek * 100}%`, left: `${50 + (Number(ayar.x) || 0)}%`, top: `${50 + (Number(ayar.y) || 0)}%` }}
      />
    </span>
  );
}

// Online sandviç kartı: büyük fotoğraf, altında ad + fiyat aralığı. Dokununca ürün sayfası açılır, ekmek orada seçilir.
// genis (bilgisayar): fiyat aralığı yerine Küçük/Büyük düğmeleri; ürün sayfası o boyun ekmeği seçili açılır.
function SandvicKarti({ u, sepet, menu, genis }) {
  const ac = () => git(`/urun/${encodeURIComponent(u.key)}`);
  const tk = tukendiMi(u) || ekmekYokMu(menu, u);
  const adet = urunSepetAdedi(sepet, u.key);
  const fiyatlar = ['normal', 'buyuk'].map((b) => Number(u.boylar?.[b]?.fiyat) || 0).filter((x) => x > 0);
  const enAz = Math.min(...fiyatlar);
  const enCok = Math.max(...fiyatlar);
  const adFotoda = adGorseldeMi(u);
  return (
    <div className={`urun-karti sandvic-karti ${tk ? 'tukendi' : ''}`}>
      <button type="button" className="urun-karti-foto" onClick={ac} aria-label={`${u.ad} ayrıntısı`}>
        <Gorsel src={u.foto} ad={u.ad} />
        <FotoAd u={u} />
        {adet > 0 && <i className="kart-rozet" key={adet}>{adet}</i>}
      </button>
      <button type="button" className="sandvic-karti-alt sandvic-karti-yazi" onClick={ac}>
        {!adFotoda && <span className="isim">{u.ad}</span>}
        {TABLET && u.malzemeler?.length > 0
          ? <span className="kisa malzeme-alt"><MalzemeListesi u={u} /></span>
          : (u.kisa || u.malzemeler?.length > 0) && <span className="kisa">{u.kisa || <MalzemeYazisi u={u} />}</span>}
        {tk ? <span className="tukendi-serit">Tükendi</span> : fiyatlar.length > 0 && !genis && (
          <span className="sandvic-fiyat">{enAz === enCok ? TL(enAz) : <>{TL(enAz)} <small>–</small> {TL(enCok)}</>}</span>
        )}
      </button>
      {genis && !tk && (
        <div className="masa-boylar">
          {[['normal', 'Küçük'], ['buyuk', 'Büyük']].filter(([b]) => Number(u.boylar?.[b]?.fiyat) > 0).map(([b, ad]) => {
            const ekmekler = ekmekKartlari(menu, u).filter((k) => k.boy === b);
            const yok = ekmekler.length > 0 && ekmekler.every(ekmekEngelli); // bu boyun bütün ekmekleri tükendi
            return <button type="button" key={b} disabled={yok} onClick={() => git(`/urun/${encodeURIComponent(u.key)}/${b}`)} aria-label={`${u.ad}, ${ad.toLocaleLowerCase('tr-TR')} ekmek${yok ? ', tükendi' : ''}`}><span>{ad}</span><b>{yok ? 'Tükendi' : TL(u.boylar[b].fiyat)}</b></button>;
          })}
        </div>
      )}
    </div>
  );
}

// Ürün tamamen verilemez mi (tükendi ya da bütün porsiyonları bitti)
const hepsiYok = (u) => tukendiMi(u) || (u.tip !== 'sandvic' && porsiyonAnahtarlari(u).every((p) => porsiyonYok(u, p)));
function UrunKarti({ u, sepet, ekle: ekleDogrudan, azalt }) {
  const adet = sepettekiAdet(sepet, u.key, 'tam');
  const ekle = (x, p) => (x.secenekler?.length ? git(`/urun/${encodeURIComponent(x.key)}`) : ekleDogrudan(x, p));
  const tk = hepsiYok(u);
  const dolu = eklenebilir(sepet, u, 'tam') <= 0;
  const rozet = kalanRozeti(u);
  return (
    <div className={`urun-karti ${tk ? 'tukendi' : ''}`} data-tk={u.key}>
      <div className="urun-karti-ust">
        <button type="button" className="urun-karti-foto" onClick={() => git(`/urun/${encodeURIComponent(u.key)}`)} aria-label={`${u.ad} ayrıntısı`}>
          <Gorsel src={u.foto} ad={u.ad} />
          <FotoAd u={u} />
          {rozet && <span className="adet-rozet">{rozet}</span>}
        </button>
        <div className="urun-karti-ekle">
          {tk ? <span className="tukendi-etiket">Tükendi</span> : adet > 0
            ? <Sayac adet={adet} artiPasif={dolu} onArti={() => ekle(u, 'tam')} onEksi={() => azalt(u.key, 'tam')} />
            : <button type="button" className="arti-dugme" aria-label={`${u.ad} sepete ekle`} onClick={() => ekle(u, 'tam')}><Ikon ad="arti" renk="#fff" kalinlik={2.6} /></button>}
        </div>
      </div>
      <button type="button" className="urun-karti-yazi" onClick={() => git(`/urun/${encodeURIComponent(u.key)}`)}>
        <span className="fiyat">{TL(u.fiyat)}</span>
        {!adGorseldeMi(u) && <span className="isim">{u.ad}</span>}
        {u.kisa && <span className="kisa">{u.kisa}</span>}
      </button>
    </div>
  );
}

// Hafif gri zeminli tabak fotoğrafı beyaz kartta kutu gibi durmasın: köşelerdeki en koyu tona göre aydınlatılır.
// Zemini zaten beyaz olan fotoğrafa dokunulmaz; ölçülemezse fotoğraf olduğu gibi kalır.
export function zeminiBeyazlat(e) {
  const img = e.target;
  if (img?.tagName !== 'IMG' || !img.naturalWidth) return;
  try {
    const n = 24;
    const c = document.createElement('canvas');
    c.width = n; c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data;
    const koyu = Math.min(...[[1, 1], [n - 2, 1], [1, n - 2], [n - 2, n - 2]].map(([x, y]) => {
      const i = (y * n + x) * 4;
      return d[i + 3] < 250 ? 255 : Math.min(d[i], d[i + 1], d[i + 2]);
    }));
    if (koyu >= 215 && koyu < 250) img.style.filter = `brightness(${(255 / koyu).toFixed(3)})`;
  } catch { /* başka adresten gelen fotoğraf okunamaz */ }
}

// tasan: Sıcak Yemekler sayfası. Tabak büyük, kartın solundan taşar (Hasret 22 Aralık'ta B'yi seçti)
function YemekSatiri({ u, sepet, ekle, azalt, kart = false, tasan = false }) {
  const sandvic = u.tip === 'sandvic';
  const porsiyonlar = sandvic
    ? [['normal', 'Küçük ekmek'], ['buyuk', 'Büyük ekmek']].filter(([b]) => u.boylar?.[b]).map(([b, ad]) => [b, ad, u.boylar[b].fiyat])
    : u.porsiyonlar?.length ? u.porsiyonlar.map((x) => [x.key, x.ad, x.fiyat])
    : u.azFiyat ? [['az', 'Az porsiyon', u.azFiyat], ['tam', 'Tam porsiyon', u.fiyat]] : [['tam', u.adet ? '1 adet' : 'Porsiyon', u.fiyat]];
  const adetli = adetliMi(u);
  const rozet = kalanRozeti(u);
  // Seçenekli ürün (örn. salata ekstraları): ürün sayfası o porsiyon seçili açılır; diğerleri doğrudan eklenir
  const ekleVeyaSor = (p) => (u.secenekler?.length ? git(`/urun/${encodeURIComponent(u.key)}/${p}`) : ekle(u, p));
  const tk = hepsiYok(u);
  return (
    <div className={`yemek-satiri ${kart ? 'yemek-kart' : ''} ${tasan ? 'yemek-tasan' : ''} ${tk ? 'tukendi' : ''}`} data-tk={u.key}>
      <button type="button" className="yemek-foto" onLoadCapture={tasan ? zeminiBeyazlat : undefined} onClick={() => git(`/urun/${encodeURIComponent(u.key)}`)} aria-label={`${u.ad} ayrıntısı`}>
        <Gorsel src={u.foto} ad={u.ad} />
        {rozet && <span className="adet-rozet">{rozet}</span>}
      </button>
      <div className="yemek-sag">
        <button type="button" className="yemek-isim" onClick={() => git(`/urun/${encodeURIComponent(u.key)}`)}>
          <UrunAdi ad={u.ad} />
          {sandvic && (u.kisa || u.malzemeler?.length > 0) && <small className="yemek-kisa">{u.kisa || <MalzemeYazisi u={u} />}</small>}
          {adetli && <small className="adet-not">Fiyat 1 adet içindir</small>}
        </button>
        {tk ? <div className="tukendi-serit">Tükendi</div> : <div className="porsiyonlar">
          {porsiyonlar.map(([p, ad, fiyat]) => {
            const adet = sepettekiAdet(sepet, u.key, p);
            const yok = !sandvic && porsiyonYok(u, p);
            const kalan = sandvic || rozet ? null : stokKalan(u, p); // hap fotoğraftaysa burada tekrar yazmaz
            if (yok && !adet) {
              return (
                <div key={p} className="porsiyon" data-tk={`${u.key}|${p}`}>
                  <button type="button" className="porsiyon-hap porsiyon-yok" disabled>
                    <span>{ad}</span>
                    <b>Tükendi</b>
                  </button>
                </div>
              );
            }
            return (
              <div key={p} className={`porsiyon ${adet ? 'secili' : ''}`} data-tk={`${u.key}|${p}`}>
                {adet > 0 ? (
                  <Sayac adet={adet} artiPasif={!sandvic && eklenebilir(sepet, u, p) <= 0} onArti={() => ekleVeyaSor(p)} onEksi={() => azalt(u.key, p)} />
                ) : (
                  <button type="button" className="porsiyon-hap" onClick={() => ekleVeyaSor(p)}>
                    <span>{kart ? String(ad).replace(/ boy$/i, '') : ad}{kalan != null && <i className="son-adet">Son {kalan}</i>}</span>
                    <b>{TL(fiyat)}</b>
                  </button>
                )}
                {adet > 0 && <small className="porsiyon-alt">{adetli ? `${adet} adet · ${TL(fiyat * adet)}` : `${ad} · ${TL(fiyat)}`}{kalan != null ? ` · son ${kalan}` : ''}</small>}
              </div>
            );
          })}
        </div>}
      </div>
    </div>
  );
}

// Kart altındaki malzeme yazısı; küçük ekmekte iki kez konan malzemenin başında kırmızı "2×"
function MalzemeYazisi({ u }) {
  const tekrar = u.haplarBoy?.normal || {};
  return u.malzemeler.map((m, i) => (
    <span key={m}>
      {i > 0 && ', '}
      {tekrar[m] >= 2 && <b className="iki-kat">{tekrar[m]}×</b>}
      {m}
    </span>
  ));
}

// Tezgah tableti: malzemeler alt alta, her biri tam adıyla; iki kez konan "×2" (yalnız bir ekmek boyundaysa hangisi olduğu da yazar)
function MalzemeListesi({ u }) {
  const kat = (m) => {
    const k = u.haplarBoy?.normal?.[m] || 0;
    const b = u.haplarBoy?.buyuk?.[m] || 0;
    if (k < 2 && b < 2) return null;
    if (k === b) return `×${k}`;
    if (b < 2) return `×${k} küçükte`;
    if (k < 2) return `×${b} büyükte`;
    return `×${k} küçük, ×${b} büyük`;
  };
  return u.malzemeler.map((m) => <span key={m}>{m}{kat(m) && <b className="iki-kat">{kat(m)}</b>}</span>);
}
