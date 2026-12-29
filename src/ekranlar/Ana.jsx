import { useEffect, useRef, useState } from 'react';
import { ACILIS, ISLETME, KAPANIS, SITE } from '../ayarlar';
import { TL, siparisDurumu, sicakHazirMi, sicakYokGunu } from '../mantik';
import { git } from '../yonlendirme';
import { TABLET, adBasili, sepeteGit } from '../tablet';
import { Ikon, Pencere, fotoYolu } from '../parcalar/parcalar';
import { GrupTanitim } from '../parcalar/GrupTanitim';
import { KapaliSerit } from '../parcalar/KapaliSerit';
import { BalikGunu } from '../parcalar/BalikGunu';
import { balikDurumu } from '../balik';
import { salataOzet } from '../salata';
import { KategoriGorsel, kategoriGorseliVar } from '../parcalar/KategoriGorsel';

// Saate göre ana sayfada büyük kartta öne çıkan kategori (Web Menü › Site ayarları)
export function oneCikanKey(menu) {
  const dilimler = [...(SITE.oneCikan || [])].filter((d) => d && d.bas && d.kat).sort((a, b) => a.bas.localeCompare(b.bas));
  if (!dilimler.length) return null;
  const simdi = new Date().toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false });
  const d = [...dilimler].reverse().find((x) => x.bas <= simdi) || dilimler[dilimler.length - 1];
  return d.kat === 'sicak' && !sicakHazirMi(menu) ? (d.yedek || 'sandvic') : d.kat;
}

// Kategori kartlarının kısa alt yazıları (küçük ekranda da kesilmeden sığar)
const KART_YAZISI = { sandvic: 'Kendin yap!', kahvalti: 'Tabağını kendin kur', sahanda: 'Menemen de var', salata: 'Kendin yap!', icecek: 'Yanına bir içecek?' };

// Ana sayfa (Getir düzeni): kırmızı üst şerit + adres hapı, tam genişlik kampanya, kategori kartları, son siparişler.
export default function Ana({ menu, menuHata, sepetAdet, sepetTutar, musteri, gecmis, tekrarla }) {
  const [acikSiparis, setAcikSiparis] = useState(null);
  const [kampanya, setKampanya] = useState(0);
  const [grupAcik, setGrupAcik] = useState(false);
  const [balikAcik, setBalikAcik] = useState(false);
  const [yon, setYon] = useState('ileri');
  // Açık/Kapalı: elle kapatma + İstanbul saatiyle açılış/kapanış (yarım dakikada bir yeniden bakılır)
  const [, setSaatTik] = useState(0);
  useEffect(() => { const t = setInterval(() => setSaatTik((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  // Telefonda ana sayfa kımıldamasın (Android'de çekince esneme / aşağı çekip yenileme / adres çubuğu oynaması). Ana sayfadan
  // çıkınca kalkar. Menü yüklenemediyse kilitlenmez: müşteri aşağı çekip yenileyebilsin.
  const menuVar = !!menu;
  useEffect(() => {
    if (!menuVar) return undefined;
    const kok = document.documentElement;
    window.scrollTo(0, 0);
    // Yükseklik CSS'te 100svh: adres çubuğu AÇIKKEN görünen alan. (100dvh, çubuk açıkken de kapalı sanılıp uzun kalabiliyor;
    // son siparişler ekranın altında kalmıştı.) Yine de görünen alan daha küçükse ölçülen değer kullanılır.
    // Yan tutulan / çok kısa ekranda sığmaz: kilit açılır, sayfa kayar.
    const gv = window.visualViewport;
    const olc = () => {
      if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) return; // klavye açık
      const gorunen = Math.floor(Math.min(window.innerHeight, gv ? gv.height * gv.scale : Infinity));
      const kisa = gorunen < 480;
      kok.classList.toggle('ana-kisa', kisa);
      kok.classList.toggle('ana-kilit', !kisa);
      kok.style.removeProperty('--ekran');
      const ana = document.querySelector('.ana');
      if (!kisa && ana && ana.offsetHeight > gorunen + 1) kok.style.setProperty('--ekran', `${gorunen}px`);
    };
    olc();
    const sayac = [150, 600, 1500].map((ms) => setTimeout(olc, ms)); // adres çubuğu yerine oturunca bir daha
    gv?.addEventListener('resize', olc);
    window.addEventListener('resize', olc);
    window.addEventListener('pageshow', olc);
    return () => {
      sayac.forEach(clearTimeout);
      gv?.removeEventListener('resize', olc);
      window.removeEventListener('resize', olc);
      window.removeEventListener('pageshow', olc);
      kok.classList.remove('ana-kilit', 'ana-kisa');
      kok.style.removeProperty('--ekran');
    };
  }, [menuVar]);
  const durum = siparisDurumu(SITE, ACILIS, KAPANIS);
  const acik = durum.acik;

  const gunun = sicakHazirMi(menu) ? (menu?.urunler || []).filter((u) => u.kat === 'sicak' && (u.alt === 'corba' || u.alt === 'sicak')).slice(0, 4) : [];
  const grupBanner = SITE.bannerGrup === false ? [] : [{ tip: 'grup', baslik: SITE.grup?.baslik || 'Ofisçe mi yiyorsunuz?', alt: SITE.grup?.alt || 'Kim ne yiyecek seçin, herkesinkini ayrı koyalım.', foto: SITE.grup?.foto, dugme: 'Nasıl?', kisa: 'x', fotolu: true }];
  // Balık Günü (Hippos › Site Ayarları): bir gün önce "Yarın", o gün "Bugün" (en başta), kalan günler "Her çarşamba"
  const balik = menu ? balikDurumu(menu, SITE, ACILIS, KAPANIS) : null;
  const balikBanner = balik ? [{ tip: 'balik', baslik: balik.baslik, alt: balik.alt, foto: balik.foto, dugme: balik.dugme, kisa: 'x', fotolu: true }] : [];
  const kampanyalar = [
    ...(balik && balik.tur !== 'her' ? [...balikBanner, ...grupBanner] : [...grupBanner, ...balikBanner]),
    ...(SITE.bannerMetin ? [{ tip: 'duyuru', etiket: 'Duyuru', baslik: 'Perpa Sandviç', alt: SITE.bannerMetin, kisa: 'Afiyet olsun', git: '/menu' }] : []),
    ...(SITE.bannerGunun === false ? [] : [{ tip: 'gunun', etiket: 'Bugün mutfakta', baslik: 'Günün Menüsü', alt: gunun.length ? gunun.map((u) => u.ad).join(', ') : menu && sicakYokGunu(menu) ? 'Hafta içi her gün ev yemekleri' : menu && !sicakHazirMi(menu) ? 'Bugünün yemekleri hazırlanıyor' : 'Bugün mutfakta ne var?', kisa: menu && sicakYokGunu(menu) ? 'Pazartesi bekleriz' : menu && !sicakHazirMi(menu) ? `Saat ${SITE.yemekSaati || '10:00'} gibi hazır` : 'Ev yemekleri, çorba, zeytinyağlılar', git: '/menu/sicak' }]),
    ...(SITE.bannerYap === false ? [] : [{ tip: 'yap', etiket: 'Sandviç', baslik: 'Kendi sandviçini yap', alt: 'Ekmeğini seç, malzemeni ekle', kisa: 'Küçük ya da büyük ekmek', git: '/yap/buyuk' }]),
    ...(menu?.tabak?.malzemeler?.length && SITE.bannerTabak !== false ? [{ tip: 'tabak', etiket: 'Kahvaltı', baslik: 'Kendi tabağını yap', alt: 'Kahvaltını dilediğin gibi kur', kisa: 'Sevdiklerini seç, tabağın hazır', git: '/tabak' }] : []),
  ];
  if (!kampanyalar.length) kampanyalar.push({ tip: 'yap', etiket: '', baslik: 'Menümüze göz atın', alt: 'Perpa Sandviç', kisa: '', git: '/menu' });
  // 5 sn'de bir kendiliğinden kayar; parmakla sağa/sola sürüklenince de değişir (süre baştan başlar)
  useEffect(() => {
    if (grupAcik || balikAcik || TABLET) return undefined;
    const id = setTimeout(() => { setYon('ileri'); setKampanya((k) => (k + 1) % kampanyalar.length); }, 5000);
    return () => clearTimeout(id);
  }, [kampanya, kampanyalar.length, grupAcik, balikAcik]);
  const kampanyaAc = (x) => (x.git ? git(x.git) : x.tip === 'balik' ? setBalikAcik(true) : setGrupAcik(true));
  function grupKapat() {
    setGrupAcik(false);
  }
  const k = kampanyalar[kampanya % kampanyalar.length];
  const dokun = useRef(null);
  const kaydi = useRef(false);
  function kDokunBasla(e) { dokun.current = e.touches[0].clientX; kaydi.current = false; }
  function kDokunBitir(e) {
    if (dokun.current == null) return;
    const dx = e.changedTouches[0].clientX - dokun.current;
    dokun.current = null;
    if (Math.abs(dx) < 40) return;
    kaydi.current = true;
    const n = kampanyalar.length;
    setYon(dx < 0 ? 'ileri' : 'geri');
    setKampanya((i) => (dx < 0 ? (i + 1) % n : (i - 1 + n) % n));
  }

  const adresVar = musteri.dis ? musteri.tabela && musteri.acikAdres : musteri.blok && musteri.kat && musteri.daire;
  const sonlar = gecmis.slice(0, 3);

  // ---- Kategori kartları: saate göre bir büyük kart, ortada 2'şerli, en altta ince şerit ----
  const katlar = menu?.kategoriler || [];
  const isteneBuyuk = oneCikanKey(menu);
  const buyuk = katlar.find((x) => x.key === isteneBuyuk) || katlar[0] || null;
  const seritler = [];
  const seritIstenen = katlar.find((x) => x.key === (SITE.serit || 'icecek') && x.key !== buyuk?.key);
  if (seritIstenen) seritler.push(seritIstenen);
  const orta = katlar.filter((x) => x !== buyuk && !seritler.includes(x));
  if (orta.length % 2 === 1) seritler.unshift(orta.pop());
  const sicakHazir = sicakHazirMi(menu);
  const sicakYok = !!menu && sicakYokGunu(menu);
  function katAlt(kat) {
    if (kat.key === 'sicak') {
      if (sicakYok) return 'Hafta içi her gün';
      if (!sicakHazir) return `Saat ${SITE.yemekSaati || '10:00'} gibi hazır`;
      return 'Bugünün menüsü'; // yemek adları karta sığmıyor, yazılmaz
    }
    return KART_YAZISI[kat.key] || kat.altBaslik || '';
  }
  // Bileşen değil düz fonksiyon: her banner kaymasında kartlar yeniden kurulup animasyon baştan oynamasın
  const katKart = (kat, tur) => {
    const yigin = kategoriGorseliVar(kat.key, tur);
    return (
    <button key={kat.key} type="button" className={`kk kk-${tur} ${yigin ? `yiginli kk-${kat.key}` : kat.foto ? 'fotolu' : ''}`} onClick={() => git(`/menu/${kat.key}`)}>
      <span className="kk-yazi">
        <b>{kat.ad}</b>
        <small>{katAlt(kat)}</small>
      </span>
      {yigin && <KategoriGorsel katKey={kat.key} tur={tur} />}
      {!yigin && kat.foto && <img className="kk-foto" src={fotoYolu(kat.foto)} alt="" loading={tur === 'buyuk' ? 'eager' : 'lazy'} />}
    </button>
    );
  };

  const satirlar = [...(buyuk ? ['1.35fr'] : []), ...Array(orta.length / 2).fill('1fr'), ...seritler.map(() => '.5fr')];

  return (
    <div className="ana">
      {TABLET ? (
        <header className="ana-bas tablet-bas">
          <b {...adBasili()}>{ISLETME}</b>
          {sepetAdet > 0 && (
            <button type="button" className="ust-git" onClick={sepeteGit} aria-label={`Sepete git, ${sepetAdet} ürün, ${TL(sepetTutar)}`}>
              <span className="ust-git-ikon"><Ikon ad="sepet" renk="#2B1D14" boyut={26} /><span className="rozet" key={sepetAdet}>{sepetAdet}</span></span>
              <span className="ust-git-yazi"><b>Sepete git</b><small>{TL(sepetTutar)}</small></span>
            </button>
          )}
        </header>
      ) : (<>
      <header className="ana-bas">
        {/* Sepet doluyken hapın sağ ucu sarı "Sepete git" olur; altta yer kaplayan buton kalktı, kategori kartları büyük kalır */}
        <div className={`adres-hap ${sepetAdet > 0 ? 'dolu' : ''}`}>
          <button type="button" className="adres-ac" onClick={() => git('/sepet')}>
            {!sepetAdet && <span className="adres-ikon"><Ikon ad="bina" renk="#9E2A2B" boyut={20} /></span>}
            <span className="adres-yazi">
              <small>
                {sepetAdet > 0 && <><span className={`adres-mini ${acik ? '' : 'kapali'}`}>{acik ? 'Açık' : 'Kapalı'}</span> · </>}
                {sepetAdet > 0 ? musteri.ad || ISLETME : musteri.ad ? `${musteri.ad} için teslimat` : `${ISLETME} · teslimat adresi`}
              </small>
              <b>{adresVar ? musteri.dis ? `${musteri.tabela}, ${musteri.acikAdres}` : `${musteri.blok} Blok · ${musteri.kat}. Kat · No ${musteri.daire}` : 'Perpa içine teslimat'}</b>
            </span>
            {!sepetAdet && <span className={`adres-durum ${acik ? '' : 'kapali'}`} title={durum.saat ? `${durum.saat.acilis}–${durum.saat.kapanis}` : 'Bugün kapalı'}>{acik ? 'Açık' : 'Kapalı'}</span>}
          </button>
          {sepetAdet > 0 && (
            <button type="button" className="ust-git" onClick={() => git('/sepet')} aria-label={`Sepete git, ${sepetAdet} ürün, ${TL(sepetTutar)}`}>
              <span className="ust-git-ikon"><Ikon ad="sepet" renk="#2B1D14" boyut={24} /><span className="rozet" key={sepetAdet}>{sepetAdet}</span></span>
              <span className="ust-git-yazi"><b>Sepete git</b><small>{TL(sepetTutar)}</small></span>
            </button>
          )}
        </div>
      </header>

      <section className={`kampanya-alan ${k.fotolu ? 'fotolu' : ''} ${kampanyalar.every((x) => x.fotolu) ? 'hepsi-foto' : ''}`} onTouchStart={kDokunBasla} onTouchEnd={kDokunBitir}>
        <button
          type="button" key={kampanya} className={`kampanya kampanya-${k.tip} ${k.fotolu ? 'kampanya-foto' : ''} giris-${yon}`}
          onClick={() => { if (kaydi.current) { kaydi.current = false; return; } kampanyaAc(k); }}
        >
          {k.fotolu ? (
            <>
              <span className="kb-ic">{k.foto && <img src={fotoYolu(k.foto)} alt="" />}</span>
              <span className="kb-yazi"><b className={k.dugme ? '' : 'tam'}>{k.baslik}</b>{k.dugme && <i>{k.dugme}</i>}<small>{k.alt}</small></span>
            </>
          ) : <>
          {k.etiket && <span className="kampanya-etiket">{k.etiket}</span>}
          <span className="kampanya-alt">{k.alt}</span>
          <svg className="kampanya-kavis" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60 L0 50 C 130 40, 260 18, 400 0 L400 60 Z" /></svg>
          </>}
        </button>
        <button type="button" className="kampanya-baslik-alan" onClick={() => kampanyaAc(k)}>
          <span className="kampanya-baslik">{k.baslik}</span>
          {k.kisa && <span className="kampanya-kisa">{k.kisa}</span>}
        </button>
        <span className="kampanya-noktalar" aria-hidden="true">
          {kampanyalar.map((_, i) => <i key={i} className={i === kampanya % kampanyalar.length ? 'on' : ''} />)}
        </span>
      </section>

      {balik && <BalikGunu acik={balikAcik} kapat={() => setBalikAcik(false)} d={balik} musteri={musteri} />}
      <GrupTanitim acik={grupAcik} kapat={grupKapat} sepetDolu={sepetAdet > 0} foto={SITE.grup?.foto} />

      <KapaliSerit durum={durum} />
      </>)}
      {menuHata && !menu && <p className="uyari">Menü yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>}

      <nav className="kk-izgara" aria-label="Kategoriler" style={menu ? { gridTemplateRows: satirlar.join(' ') } : undefined}>
        {buyuk && katKart(buyuk, 'buyuk')}
        {orta.map((kat) => katKart(kat, 'orta'))}
        {seritler.map((kat) => katKart(kat, 'serit'))}
        {!menu && !menuHata && [0, 1, 2, 3, 4].map((i) => <span key={i} className={`kk kk-${i ? 'orta' : 'buyuk'} iskelet`} />)}
      </nav>

      {sonlar.length > 0 && (
        <section className="sonlar-mini" aria-label="Son siparişlerin">
          {sonlar.slice(0, 2).map((s) => (
            <div key={s.id} className="son-mini">
              <button type="button" className="son-mini-ic" onClick={() => setAcikSiparis(s)}>
                <small>{new Date(s.tarih).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} · {TL(s.toplam)}</small>
                <b>{s.ozet}</b>
              </button>
              <button type="button" className="son-mini-tekrar" onClick={() => tekrarla(s)} aria-label="Bu siparişi tekrarla">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3L20 9 M20 4v5h-5 M20 12a8 8 0 0 1-14 5.3L4 15 M4 20v-5h5" /></svg>
                <span>Tekrarla</span>
              </button>
            </div>
          ))}
        </section>
      )}

      <Pencere
        acik={!!acikSiparis}
        kapat={() => setAcikSiparis(null)}
        baslik={acikSiparis ? new Date(acikSiparis.tarih).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : ''}
        alt={<button type="button" className="ana-dugme" onClick={() => { const s = acikSiparis; setAcikSiparis(null); tekrarla(s); }}>Bunu tekrarla</button>}
      >
        {acikSiparis && <SiparisIcerik siparis={acikSiparis} />}
      </Pencere>
    </div>
  );
}

export function SiparisIcerik({ siparis }) {
  return (
    <div className="siparis-icerik">
      {siparis.sepet.map((k) => (
        <div key={k.uid} className="si-satir">
          <span className="si-adet">{k.adet}×</span>
          <span className="si-isim">
            {k.ad}
            {k.tip === 'sandvic' && ((k.secimler || []).length > 0 || (k.ekstralar || []).length > 0) && <small>{[...(k.secimler || []).map((x) => x.ad), ...(k.ekstralar || []).map((e) => `+${e.ad}`)].join(', ')}</small>}
            {k.salata && <small>{salataOzet(k)}</small>}
            {k.tip === 'urun' && !k.salata && (k.ekler || []).length > 0 && <small>{k.ekler.map((e) => `+${e.ad}${e.adet > 1 ? ` ×${e.adet}` : ''}`).join(', ')}</small>}
            {(k.tip === 'byo' || k.tip === 'tabak') && <small>{[k.ekmek?.ad, ...k.malzemeler.map((m) => (m.adet > 1 ? `${m.ad} ×${m.adet}` : m.ad))].filter(Boolean).join(', ')}</small>}
            {k.not && <small>Not: {k.not}</small>}
          </span>
          <span className="si-fiyat">{TL(k.birim * k.adet)}</span>
        </div>
      ))}
      <div className="si-toplam"><span>Toplam</span><b>{TL(siparis.toplam)}</b></div>
    </div>
  );
}
