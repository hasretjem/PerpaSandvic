import { useEffect, useState } from 'react';
import { ACILIS, ISLETME, KAPANIS } from '../ayarlar';
import { TL, acikMi } from '../mantik';
import { git } from '../yonlendirme';
import { Gorsel, Ikon, Pencere, SepetDugmesi } from '../parcalar/parcalar';

// Ana sayfa: kaydırma yok, her şey tek ekranda.
export default function Ana({ menu, menuHata, sepetAdet, sepetTutar, musteri, gecmis, tekrarla }) {
  const [acikSiparis, setAcikSiparis] = useState(null);
  const [kampanya, setKampanya] = useState(0);
  const acik = acikMi(new Date(), ACILIS, KAPANIS);

  const gunun = (menu?.urunler || []).filter((u) => u.kat === 'sicak' && (u.alt === 'corba' || u.alt === 'sicak')).slice(0, 4);
  const kampanyalar = [
    { tip: 'gunun', baslik: 'Günün Menüsü', alt: gunun.length ? gunun.map((u) => u.ad).join(' · ') : 'Bugün mutfakta ne var?', git: '/menu/sicak' },
    { tip: 'yap', baslik: 'Kendi sandviçini yap', alt: 'Ekmeğini seç, malzemeni ekle', git: '/yap/buyuk' },
  ];
  useEffect(() => {
    const id = setInterval(() => setKampanya((k) => (k + 1) % kampanyalar.length), 5000);
    return () => clearInterval(id);
  }, [kampanyalar.length]);
  const k = kampanyalar[kampanya];

  const adresVar = musteri.blok && musteri.kat && musteri.daire;
  const sonlar = gecmis.slice(0, 3);

  return (
    <div className="ana">
      <header className="ana-ust">
        <div className="logo">
          <span className="logo-ikon"><Ikon ad="sandvic" renk="#FFF4E8" /></span>
          <span className="logo-isim">{ISLETME}</span>
        </div>
        <span className={`acik-rozet ${acik ? '' : 'kapali'}`}>{acik ? 'Açık' : 'Kapalı'} · {ACILIS}–{KAPANIS}</span>
      </header>

      <button type="button" className="adres-kutu" onClick={() => git('/sepet')}>
        <span className="adres-ikon"><Ikon ad="bina" renk="#C2410C" /></span>
        <span className="adres-yazi">
          <small>{musteri.ad ? `${musteri.ad} için teslimat` : 'Teslimat adresi'}</small>
          <b>{adresVar ? `${musteri.blok} Blok · ${musteri.kat}. Kat · No ${musteri.daire}` : 'Perpa içine teslimat'}</b>
        </span>
      </button>

      <button type="button" className={`kampanya kampanya-${k.tip}`} onClick={() => git(k.git)}>
        <span className="kampanya-etiket">{k.tip === 'gunun' ? 'Bugün mutfakta' : 'Açık büfe'}</span>
        <span className="kampanya-baslik">{k.baslik}</span>
        <span className="kampanya-alt">{k.alt}</span>
        <span className="kampanya-git">Göz at <Ikon ad="sag" boyut={16} /></span>
        <span className="kampanya-noktalar" aria-hidden="true">
          {kampanyalar.map((_, i) => <i key={i} className={i === kampanya ? 'on' : ''} />)}
        </span>
      </button>

      {menuHata && !menu && <p className="uyari">Menü yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>}

      <nav className="kat-kutulari" aria-label="Kategoriler">
        {(menu?.kategoriler || []).map((kat) => (
          <button type="button" key={kat.key} className="kat-kutu" onClick={() => git(`/menu/${kat.key}`)}>
            <Gorsel src={kat.foto} ad={kat.ad} className="kat-kutu-foto" />
            <span className="kat-kutu-isim">{kat.ad}</span>
          </button>
        ))}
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
            {k.tip === 'byo' && <small>{[k.ekmek.ad, ...k.malzemeler.map((m) => (m.adet > 1 ? `${m.ad} ×${m.adet}` : m.ad))].join(', ')}</small>}
            {k.not && <small>Not: {k.not}</small>}
          </span>
          <span className="si-fiyat">{TL(k.birim * k.adet)}</span>
        </div>
      ))}
      <div className="si-toplam"><span>Toplam</span><b>{TL(siparis.toplam)}</b></div>
    </div>
  );
}
