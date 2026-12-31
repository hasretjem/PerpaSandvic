import { useCallback, useEffect, useState } from 'react';
import { menuGetir } from './api';
import { siteAyarUygula } from './ayarlar';
import { gecmiseEkle, gecmisOku, grupOku, grupYaz, musteriOku, musteriYaz, sepetOku, sepetYaz } from './depo';
import { TL, adetDegistir, eklenebilir, menudenAzalt, sepetAdet, sepetToplam, sepeteEkle, kalemGovdesi, sepeteSandvicKoy, sepetiTazele, yeniUid } from './mantik';
import { BOS_GRUP } from './grup';
import { BOS_TERCIH } from './tercih';
import { git, useRota } from './yonlendirme';
import { useGuncelle } from './guncelle';
import Ana from './ekranlar/Ana';
import Menu from './ekranlar/Menu';
import Urun from './ekranlar/Urun';
import UrunSandvic from './ekranlar/UrunSandvic';
import Yap from './ekranlar/Yap';
import Tabak from './ekranlar/Tabak';
import Salata from './ekranlar/Salata';
import Sepet from './ekranlar/Sepet';
import Tamam from './ekranlar/Tamam';
import Gecmis from './ekranlar/Gecmis';
import MasaAna from './ekranlar/MasaAna';
import { MasaKabuk } from './parcalar/Masa';
import { useGenis } from './genis';
import { TABLET, sepeteGit, useTablet } from './tablet';

function ozetle(sepet) {
  const adlar = sepet.map((k) => (k.adet > 1 ? `${k.adet}× ${k.ad}` : k.ad));
  return adlar.length > 2 ? `${adlar.slice(0, 2).join(', ')} +${adlar.length - 2}` : adlar.join(', ');
}

export default function App() {
  const rota = useRota();
  const genis = useGenis() && !TABLET; // bilgisayar görünümü
  const [menu, setMenu] = useState(null);
  const [menuHata, setMenuHata] = useState(false);
  const [sepet, setSepetHam] = useState(TABLET ? [] : sepetOku);
  const [musteri, setMusteriHam] = useState(TABLET ? {} : musteriOku);
  const [gecmis, setGecmis] = useState(TABLET ? [] : gecmisOku);
  const [grup, setGrup] = useState(() => ({ ...BOS_GRUP, ...grupOku() }));
  const [tercih, setTercih] = useState(BOS_TERCIH); // çatal/ekmek hapları + not; her siparişte boş başlar
  const [bildirim, setBildirim] = useState('');
  useGuncelle(rota.ad, tercih.secili.length > 0 || !!tercih.not);

  const setSepet = useCallback((f) => {
    setSepetHam((s) => {
      const yeni = typeof f === 'function' ? f(s) : f;
      if (!TABLET) sepetYaz(yeni); // tablette sepeti Hippos saklar
      return yeni;
    });
  }, []);
  const setMusteri = useCallback((m) => { setMusteriHam(m); musteriYaz(m); }, []);

  useEffect(() => { grupYaz(grup); }, [grup]);
  useEffect(() => { if (!sepet.length) { setGrup(BOS_GRUP); setTercih(BOS_TERCIH); } }, [sepet.length]);

  // Menü: açılışta, sayfaya geri dönülünce (tükendi / günün yemekleri değişmiş olabilir) ve sipariş göndermeden hemen önce
  const menuTazele = useCallback(async () => {
    const m = await menuGetir();
    siteAyarUygula(m?.site);
    setMenu(m);
    setSepet((s) => sepetiTazele(s, m));
    return m;
  }, [setSepet]);
  useEffect(() => {
    if (TABLET) return undefined; // menü Hippos'tan gelir
    menuTazele().catch(() => setMenuHata(true));
    const gorunur = () => { if (document.visibilityState === 'visible') menuTazele().catch(() => {}); };
    document.addEventListener('visibilitychange', gorunur);
    const t = setInterval(() => { if (document.visibilityState === 'visible') menuTazele().catch(() => {}); }, 120000);
    return () => { document.removeEventListener('visibilitychange', gorunur); clearInterval(t); };
  }, [menuTazele]);
  // Telefonda aşağı çekince sayfa yenilenmesin (menü ve sipariş durumu kendiliğinden tazeleniyor). Menü hiç yüklenemediyse açık kalır:
  // ana ekrana ekli uygulamada başka yenileme yolu yok.
  const menuGeldi = !!menu;
  useEffect(() => { document.documentElement.classList.toggle('yenileme-yok', menuGeldi); }, [menuGeldi]);

  useEffect(() => {
    if (!bildirim) return undefined;
    const t = setTimeout(() => setBildirim(''), 2200);
    return () => clearTimeout(t);
  }, [bildirim]);

  // Hızlı stoklu ürün: sepete kalan adetten fazlası eklenemez
  const ekle = (u, porsiyon = 'tam', adet = 1, not = '') => {
    const izin = Math.min(adet, eklenebilir(sepet, u, porsiyon));
    if (izin <= 0) { setBildirim(porsiyon === 'az' ? 'Bu porsiyondan kalmadı 🙏' : 'Bu üründen kalmadı 🙏'); return; }
    if (izin < adet) setBildirim(`Bu üründen sadece ${izin} adet ekleyebildik.`);
    setSepet((s) => sepeteEkle(s, u, porsiyon, izin, not));
  };
  const azalt = (key, porsiyon) => setSepet((s) => menudenAzalt(s, key, porsiyon));
  const adetDegis = (uid, fark) => setSepet((s) => adetDegistir(s, uid, fark));
  const sepeteKoyByo = (kalem) => setSepet((s) => [...s, kalem]);
  // Tablette siparişteki sandviç düzenlenir: aynı satır yerinde güncellenir (adedi korunur)
  const sepetteDegistir = (kalem) => setSepet((s) => (s.some((x) => x.uid === kalem.uid) ? s.map((x) => (x.uid === kalem.uid ? { ...kalem, adet: x.adet } : x)) : [...s, kalem]));
  const sepeteKoySandvic = (kalem, adet) => setSepet((s) => sepeteSandvicKoy(s, kalem, adet));

  function tekrarla(siparis) {
    const yeni = siparis.sepet.map((k) => ({ ...k, uid: yeniUid() }));
    const tazesi = menu ? sepetiTazele(yeni, menu) : yeni;
    const eksik = yeni.length - tazesi.length;
    setSepet((s) => [...s, ...tazesi]);
    if (eksik > 0) setBildirim(`${eksik} ürün artık menüde yok, onu eklemedik.`);
    git('/sepet');
  }

  function siparisBitti({ id, kod, sepet: s, toplam, odeme, not }) {
    setGecmis(gecmiseEkle({ id, kod, tarih: new Date().toISOString(), sepet: s, toplam, odeme, not, ozet: ozetle(s), durum: 'bekliyor' }));
    setSepet([]);
  }

  function durumGuncelle(id, durum, sebep) {
    const g = gecmisOku().map((x) => (x.id === id ? { ...x, durum, sebep } : x));
    try { localStorage.setItem('perpa_gecmis', JSON.stringify(g)); } catch { /* */ }
    setGecmis(g);
  }

  const ek = useTablet({ sepet, setSepet, setMenu, govde: kalemGovdesi, adetDegis });
  const ortak = { menu, sepet, sepetAdet: sepetAdet(sepet) + ek.adet, sepetTutar: sepetToplam(sepet) + ek.tutar, kisi: ek.kisi, bildir: setBildirim };
  useEffect(() => { document.documentElement.classList.toggle('tablet-dolu', TABLET && ortak.sepetAdet > 0); }, [ortak.sepetAdet]);
  let ekran;
  switch (rota.ad) {
    case 'menu':
      ekran = <Menu {...ortak} katKey={rota.kat} ekle={ekle} azalt={azalt} sepeteKoyKalem={sepeteKoyByo} genis={genis} />;
      break;
    case 'urun':
      ekran = menu?.urunler.find((x) => x.key === rota.key)?.tip === 'sandvic'
        // Hazır sandviç kendin yap ekranında yalnız tezgah tabletinde açılır; müşteri görsel + malzemeler + ekmek seçimi görür (Hasret, 31 Aralık)
        ? (TABLET && menu?.urunler?.find((x) => x.key === rota.key)?.yapla
          ? <Yap key={`s-${rota.key}`} {...ortak} boyBaslangic={rota.boy} sablon={menu.urunler.find((x) => x.key === rota.key)} sepeteKoySandvic={sepeteKoySandvic} />
          : <UrunSandvic key={`${rota.key}-${rota.boy}`} {...ortak} urunKey={rota.key} boyBaslangic={rota.boy} sepeteKoySandvic={sepeteKoySandvic} />)
        : <Urun key={`${rota.key}-${rota.boy}`} {...ortak} urunKey={rota.key} porsiyonBaslangic={rota.boy} sepeteKoy={ekle} sepeteKoyKalem={sepeteKoyByo} />;
      break;
    case 'yap':
      ekran = <Yap key={rota.duz || 'yeni'} {...ortak} boyBaslangic={rota.boy} duzenle={rota.duz} sepeteKoyByo={rota.duz ? sepetteDegistir : sepeteKoyByo} />;
      break;
    case 'tabak':
      ekran = <Tabak {...ortak} sepeteKoyByo={sepeteKoyByo} />;
      break;
    case 'salata':
      ekran = <Salata {...ortak} boyBaslangic={rota.boy} sepeteKoyKalem={sepeteKoyByo} sepeteKoy={ekle} azalt={azalt} />;
      break;
    case 'sepet':
      ekran = <Sepet menu={menu} menuTazele={menuTazele} sepet={sepet} setSepet={setSepet} adetDegis={adetDegis} grup={grup} setGrup={setGrup} tercih={tercih} setTercih={setTercih} musteri={musteri} setMusteri={setMusteri} siparisBitti={siparisBitti} />;
      break;
    case 'tamam':
      ekran = <Tamam key={rota.id} id={rota.id} gecmis={gecmis} durumGuncelle={durumGuncelle} />;
      break;
    case 'gecmis':
      ekran = <Gecmis gecmis={gecmis} tekrarla={tekrarla} />;
      break;
    default:
      ekran = genis ? <MasaAna {...ortak} menuHata={menuHata} musteri={musteri} gecmis={gecmis} tekrarla={tekrarla} /> : <Ana {...ortak} menuHata={menuHata} musteri={musteri} gecmis={gecmis} tekrarla={tekrarla} />;
  }

  if (genis && rota.ad !== 'ana') {
    ekran = <MasaKabuk {...ortak} rota={rota} musteri={musteri} gecmis={gecmis} ekle={ekle} adetDegis={adetDegis}>{ekran}</MasaKabuk>;
  }

  return (
    <>
      {menu?.eski && rota.ad !== 'tamam' && <div className="cevrimdisi">Bağlantı zayıf, son kaydedilen menü gösteriliyor</div>}
      {ekran}
      {TABLET && ortak.sepetAdet > 0 && (rota.ad === 'ana' || rota.ad === 'menu') && (
        <button type="button" className="tablet-cubuk" onClick={sepeteGit}><b>{ortak.sepetAdet}</b><span>Siparişi bitir</span><strong>{TL(ortak.sepetTutar)}</strong></button>
      )}
      {bildirim && <div className="bildirim" role="status">{bildirim}</div>}
    </>
  );
}
