import { useState } from 'react';
import { ACILIS, KAPANIS, SITE } from '../ayarlar';
import { TL, sicakHazirMi, sicakYokGunu } from '../mantik';
import { git } from '../yonlendirme';
import { kartDizilimi } from '../genis';
import { balikDurumu } from '../balik';
import { Pencere, fotoYolu } from '../parcalar/parcalar';
import { MasaBas, useDurum } from '../parcalar/Masa';
import { KartVideo, VIDEO_VARSAYILAN } from '../parcalar/KartVideo';
import { MasaBanner } from '../parcalar/MasaBanner';
import { KapaliSerit } from '../parcalar/KapaliSerit';
import { GrupTanitim } from '../parcalar/GrupTanitim';
import { BalikGunu } from '../parcalar/BalikGunu';
import { SiparisIcerik, oneCikanKey } from './Ana';

// Bilgisayar ana sayfası: iki büyük kategori kartı, altında küçük kartlar, en altta kayan tek banner. Ekrana sığar, kaydırılmaz.
const YAP = { sandvic: { tur: 'sandvic', yol: '/yap/buyuk' }, kahvalti: { tur: 'tabak', yol: '/tabak' }, salata: { tur: 'salata', yol: '/salata/kucuk' } };

function KartGorsel({ kat, menu }) {
  const yap = YAP[kat.key];
  const video = yap && (menu.yapKartlari?.[yap.tur] || VIDEO_VARSAYILAN[yap.tur]);
  if (video?.video) return <KartVideo key={video.video} ayar={video} />;
  if (kat.key === 'sicak') return <img className="mk-foto" src="/kategori/genis-sicak.webp" alt="" />;
  if (kat.key === 'icecek') return <img className="mk-foto" src="/kategori/genis-icecek.webp" alt="" />;
  if (kat.key === 'sahanda') {
    const u = menu.urunler.find((x) => x.kat === 'sahanda' && x.foto && /kavurmal[ıi] sahanda/i.test(x.ad));
    return <img className="mk-foto" src={u ? fotoYolu(u.foto) : '/kategori/sahanda.webp'} alt="" />;
  }
  const foto = kat.foto || menu.urunler.find((x) => x.kat === kat.key && x.foto)?.foto;
  return foto ? <img className="mk-foto" src={fotoYolu(foto)} alt="" /> : null;
}

export default function MasaAna({ menu, menuHata, sepetAdet, sepetTutar, musteri, gecmis, tekrarla }) {
  const [grupAcik, setGrupAcik] = useState(false);
  const [balikAcik, setBalikAcik] = useState(false);
  const [acikSiparis, setAcikSiparis] = useState(null);
  const durum = useDurum();
  const sicakHazir = sicakHazirMi(menu);
  const { buyukler, kucukler } = kartDizilimi(menu?.kategoriler || [], oneCikanKey(menu), sicakHazir);
  const balik = menu ? balikDurumu(menu, SITE, ACILIS, KAPANIS) : null;
  const son = gecmis[0];

  const kart = (kat, buyuk) => {
    const yap = YAP[kat.key];
    const yapVar = kat.key === 'sandvic' ? !!menu.byo : kat.key === 'kahvalti' ? !!menu.tabak?.malzemeler?.length : !!yap;
    const alt = kat.key === 'sicak' ? (sicakHazir ? 'Bugünün menüsü hazır' : menu && sicakYokGunu(menu) ? 'Hafta içi her gün' : `Saat ${SITE.yemekSaati || '10:00'} gibi hazır`) : kat.altBaslik;
    return (
      <div key={kat.key} className={`mk mk-${kat.key} ${buyuk ? 'buyuk' : ''}`}>
        <KartGorsel kat={kat} menu={menu} />
        <button type="button" className="mk-ac" onClick={() => git(`/menu/${kat.key}`)}>
          <b>{kat.ad}</b>
          {alt && <small>{alt}</small>}
        </button>
        {yapVar && <button type="button" className="mk-yap" onClick={() => git(yap.yol)} aria-label={`${kat.ad}: kendin yap`}>Kendin yap!</button>}
      </div>
    );
  };

  // Altta tek banner, duyurular sırayla kayar. Balık Günü bir gün önce ve o gün başa geçer (telefondaki gibi).
  const grupBanner = SITE.bannerGrup === false ? [] : [{ tip: 'grup', baslik: SITE.grup?.baslik || 'Ofisçe mi yiyorsunuz?', alt: SITE.grup?.alt || 'Kim ne yiyecek seçin, herkesinkini ayrı koyalım.', foto: SITE.grup?.foto, dugme: 'Nasıl?', ac: () => setGrupAcik(true) }];
  const balikBanner = balik ? [{ tip: 'balik', baslik: balik.baslik, alt: balik.alt, foto: balik.foto, dugme: balik.dugme || 'Bilgi al', ac: () => setBalikAcik(true) }] : [];
  const bannerlar = balik && balik.tur !== 'her' ? [...balikBanner, ...grupBanner] : [...grupBanner, ...balikBanner];

  return (
    <div className="masa masa-ana">
      <MasaBas musteri={musteri} gecmis={gecmis} sepetAdet={sepetAdet} sepetTutar={sepetTutar}>
        {menu && son && (
          <div className="masa-son">
            <button type="button" className="masa-son-ic" onClick={() => setAcikSiparis(son)}><b>Son siparişiniz</b><small>{son.ozet}</small></button>
            <button type="button" className="masa-son-tekrar" onClick={() => tekrarla(son)}>Tekrarla</button>
          </div>
        )}
      </MasaBas>
      <main className="masa-ana-ic">
        <KapaliSerit durum={durum} />
        {menuHata && !menu && <p className="masa-duyuru uyarili">Menü yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>}
        {SITE.bannerMetin && menu && <p className="masa-duyuru">{SITE.bannerMetin}</p>}
        <nav className="mk-buyukler" aria-label="Öne çıkan kategoriler">
          {menu ? buyukler.map((k) => kart(k, true)) : !menuHata && [0, 1].map((i) => <span key={i} className="mk buyuk iskelet" />)}
        </nav>
        <nav className="mk-kucukler" aria-label="Diğer kategoriler">
          {menu ? kucukler.map((k) => kart(k, false)) : !menuHata && [0, 1, 2, 3].map((i) => <span key={i} className="mk iskelet" />)}
        </nav>
        {menu && <MasaBanner bannerlar={bannerlar} dur={grupAcik || balikAcik || !!acikSiparis} />}
      </main>

      {balik && <BalikGunu acik={balikAcik} kapat={() => setBalikAcik(false)} d={balik} musteri={musteri} />}
      <GrupTanitim acik={grupAcik} kapat={() => setGrupAcik(false)} sepetDolu={sepetAdet > 0} foto={SITE.grup?.foto} />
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
