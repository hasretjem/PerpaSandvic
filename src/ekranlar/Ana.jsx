import { useEffect, useRef, useState } from 'react';
import { ACILIS, ISLETME, KAPANIS, SITE } from '../ayarlar';
import { TL, acikMi, sicakHazirMi } from '../mantik';
import { git } from '../yonlendirme';
import { Ikon, Pencere, SepetDugmesi, fotoYolu } from '../parcalar/parcalar';

// Saate göre ana sayfada büyük kartta öne çıkan kategori (Web Menü › Site ayarları)
function oneCikanKey(menu) {
  const dilimler = [...(SITE.oneCikan || [])].filter((d) => d && d.bas && d.kat).sort((a, b) => a.bas.localeCompare(b.bas));
  if (!dilimler.length) return null;
  const simdi = new Date().toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false });
  const d = [...dilimler].reverse().find((x) => x.bas <= simdi) || dilimler[dilimler.length - 1];
  return d.kat === 'sicak' && !sicakHazirMi(menu) ? (d.yedek || 'sandvic') : d.kat;
}

// Ana sayfa (Getir düzeni): kırmızı üst şerit + adres hapı, tam genişlik kampanya, kategori kartları, son siparişler.
export default function Ana({ menu, menuHata, sepetAdet, sepetTutar, musteri, gecmis, tekrarla }) {
  const [acikSiparis, setAcikSiparis] = useState(null);
  const [kampanya, setKampanya] = useState(0);
  const [yon, setYon] = useState('ileri');
  const acik = acikMi(new Date(), ACILIS, KAPANIS);

  const gunun = sicakHazirMi(menu) ? (menu?.urunler || []).filter((u) => u.kat === 'sicak' && (u.alt === 'corba' || u.alt === 'sicak')).slice(0, 4) : [];
  const kampanyalar = [
    ...(SITE.bannerMetin ? [{ tip: 'duyuru', baslik: SITE.bannerMetin, alt: '', git: '/menu' }] : []),
    ...(SITE.bannerGunun === false ? [] : [{ tip: 'gunun', baslik: 'Günün Menüsü', alt: gunun.length ? gunun.map((u) => u.ad).join(' · ') : menu && !sicakHazirMi(menu) ? `Bugünün yemekleri hazırlanıyor · saat ${SITE.yemekSaati || '10:00'} gibi` : 'Bugün mutfakta ne var?', git: '/menu/sicak' }]),
    ...(SITE.bannerYap === false ? [] : [{ tip: 'yap', baslik: 'Kendi sandviçini yap', alt: 'Ekmeğini seç, malzemeni ekle', git: '/yap/buyuk' }]),
    ...(menu?.tabak?.malzemeler?.length && SITE.bannerTabak !== false ? [{ tip: 'tabak', baslik: 'Kendi tabağını yap', alt: 'Kahvaltını dilediğin gibi kur', git: '/tabak' }] : []),
  ];
  if (!kampanyalar.length) kampanyalar.push({ tip: 'yap', baslik: 'Menümüze göz atın', alt: '', git: '/menu' });
  // 5 sn'de bir kendiliğinden kayar; parmakla sağa/sola sürüklenince de değişir (süre baştan başlar)
  useEffect(() => {
    const id = setTimeout(() => { setYon('ileri'); setKampanya((k) => (k + 1) % kampanyalar.length); }, 5000);
    return () => clearTimeout(id);
  }, [kampanya, kampanyalar.length]);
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

  const adresVar = musteri.blok && musteri.kat && musteri.daire;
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
  const sicakAdlar = (menu?.urunler || []).filter((u) => u.kat === 'sicak' && (u.alt === 'corba' || u.alt === 'sicak')).slice(0, 3).map((u) => u.ad);
  function katAlt(kat, buyukMu) {
    if (kat.key === 'sicak') {
      if (!sicakHazir) return `Saat ${SITE.yemekSaati || '10:00'} gibi hazır`;
      if (buyukMu && sicakAdlar.length) return `${sicakAdlar.join(', ')}…`;
    }
    return kat.altBaslik || '';
  }
  const KatKart = ({ kat, tur }) => (
    <button type="button" className={`kk kk-${tur} ${kat.foto ? 'fotolu' : ''}`} onClick={() => git(`/menu/${kat.key}`)}>
      <span className="kk-yazi">
        <b>{kat.ad}</b>
        <small>{katAlt(kat, tur === 'buyuk')}</small>
      </span>
      {kat.key === 'sicak' && !sicakHazir && <span className="kk-rozet">Hazırlanıyor</span>}
      {kat.foto && <img className="kk-foto" src={fotoYolu(kat.foto)} alt="" loading={tur === 'buyuk' ? 'eager' : 'lazy'} />}
    </button>
  );

  return (
    <div className="ana">
      <header className="ana-bas">
        <div className="ana-bas-ust">
          <div className="logo">
            <span className="logo-ikon"><Ikon ad="sandvic" renk="#9E2A2B" /></span>
            <span className="logo-isim">{ISLETME}</span>
          </div>
          <span className={`acik-rozet ${acik ? '' : 'kapali'}`}>{acik ? 'Açık' : 'Kapalı'} · {ACILIS}–{KAPANIS}</span>
        </div>
        <button type="button" className="adres-hap" onClick={() => git('/sepet')}>
          <span className="adres-ikon"><Ikon ad="bina" renk="#9E2A2B" /></span>
          <span className="adres-yazi">
            <small>{musteri.ad ? `${musteri.ad} için teslimat` : 'Teslimat adresi'}</small>
            <b>{adresVar ? `${musteri.blok} Blok · ${musteri.kat}. Kat · No ${musteri.daire}` : 'Perpa içine teslimat'}</b>
          </span>
          <Ikon ad="sag" boyut={18} renk="#6B6661" />
        </button>
      </header>

      <section className="kampanya-alan">
        <button
          type="button" key={kampanya} className={`kampanya kampanya-${k.tip} giris-${yon}`}
          onTouchStart={kDokunBasla} onTouchEnd={kDokunBitir}
          onClick={() => { if (kaydi.current) { kaydi.current = false; return; } git(k.git); }}
        >
          <span className="kampanya-etiket">{k.tip === 'gunun' ? 'Bugün mutfakta' : k.tip === 'tabak' ? 'Kahvaltı' : k.tip === 'duyuru' ? 'Duyuru' : 'Sandviç'}</span>
          <span className="kampanya-baslik">{k.baslik}</span>
          <span className="kampanya-alt">{k.alt}</span>
          <span className="kampanya-git">Göz at <Ikon ad="sag" boyut={16} /></span>
        </button>
        <span className="kampanya-noktalar" aria-hidden="true">
          {kampanyalar.map((_, i) => <i key={i} className={i === kampanya % kampanyalar.length ? 'on' : ''} />)}
        </span>
      </section>

      {!SITE.siparisAcik && <p className="uyari">{SITE.kapaliMesaj || 'Şu an sipariş alamıyoruz, anlayışınız için teşekkür ederiz 🙏'}</p>}
      {menuHata && !menu && <p className="uyari">Menü yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>}

      <nav className="kk-izgara" aria-label="Kategoriler">
        {buyuk && <KatKart kat={buyuk} tur="buyuk" />}
        {orta.map((kat) => <KatKart key={kat.key} kat={kat} tur="orta" />)}
        {seritler.map((kat) => <KatKart key={kat.key} kat={kat} tur="serit" />)}
        {!menu && !menuHata && [0, 1, 2, 3].map((i) => <span key={i} className={`kk kk-${i ? 'orta' : 'buyuk'} iskelet`} />)}
      </nav>

      {sonlar.length > 0 && (
        <section className="sonlar">
          <div className="sonlar-ust">
            <h2>Son siparişlerin</h2>
            <button type="button" className="bag" onClick={() => git('/gecmis')}>Tümü <Ikon ad="sag" boyut={16} /></button>
          </div>
          <div className="sonlar-liste">
            {sonlar.slice(0, 2).map((s) => (
              <div key={s.id} className="son-kart">
                <button type="button" className="son-kart-ic" onClick={() => setAcikSiparis(s)}>
                  <small>{new Date(s.tarih).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} · {TL(s.toplam)}</small>
                  <b>{s.ozet}</b>
                </button>
                <button type="button" className="tekrarla" onClick={() => tekrarla(s)}>Tekrarla</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <SepetDugmesi adet={sepetAdet} toplam={sepetTutar} />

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
            {k.tip === 'urun' && (k.ekler || []).length > 0 && <small>{k.ekler.map((e) => `+${e.ad}${e.adet > 1 ? ` ×${e.adet}` : ''}`).join(', ')}</small>}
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
