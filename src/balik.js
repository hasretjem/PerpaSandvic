// Balık Günü: haftada bir gün taze hamsi (Hippos › Site Ayarları › Balık Günü'nden yönetilir, menüyle birlikte gelir).
// site.balik = { acik, gun (0=Pazartesi), hafta: { tarih, durum: 'dolu' | 'yok' }, foto, saatBas, saatSon,
//   herBaslik, herAlt, yarinBaslik, yarinAlt, bugunBaslik, bugunAlt, urunler: [{ key, ad, fiyat, foto }] }
import { GUN_ADLARI, gunSaati, istanbulDk, istanbulGun, saatDk, sicakHazirMi, stokKalan, tukendiMi, porsiyonYok } from './mantik';

export const BALIK_VARSAYILAN = {
  acik: true, gun: 2, foto: '', saatBas: '11:00', saatSon: '15:30',
  herBaslik: 'Her Çarşamba Balık Günü', herAlt: 'Taze hamsi var, çarşambaya söz vermeyin!',
  yarinBaslik: 'Yarın Balık Günü', yarinAlt: 'Taze hamsi, sınırlı sayıda. Ayırtmayı unutmayın!',
  bugunBaslik: 'Bugün Balık Günü', bugunAlt: 'Taze hamsi, sınırlı sayıda. Mevsim salata dahil.',
};
const gunTarihi = (simdi, ek) => new Date(simdi.getTime() + ek * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

// Gösterilecek balık günü bilgisi; gösterilmeyecekse null.
// tur: 'yarin' (bir gün önce; ayırtma sadece bu gün) · 'bugun' (sipariş) · 'her' (kalan günler: hatırlatma)
export function balikDurumu(menu, site, acilis, kapanis, simdi = new Date()) {
  const s = site?.balik;
  if (!s) return null;
  const a = { ...BALIK_VARSAYILAN, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v !== '' && v != null)) };
  if (a.acik === false || !(a.urunler || []).length) return null;
  const bugunGun = istanbulGun(simdi);
  const gun = Number(a.gun);
  const saat = gunSaati(site, acilis, kapanis, gun);
  if (!saat.acik) return null;
  const dk = istanbulDk(simdi);
  let ek = (gun - bugunGun + 7) % 7;
  if (ek === 0 && dk >= (saatDk(saat.kapanis) ?? 1440)) ek = 7; // dükkân kapandı: sıradaki haftanın hatırlatması
  const tur = ek === 0 ? 'bugun' : ek === 1 ? 'yarin' : 'her';
  const yarin = tur === 'yarin';
  const tarih = gunTarihi(simdi, ek);
  const hafta = a.hafta?.tarih === tarih ? a.hafta.durum : null;
  if (hafta === 'yok') return null;

  const hazir = tur === 'bugun' && sicakHazirMi(menu);
  let urunler = a.urunler.map((x) => {
    const u = hazir ? (menu.urunler || []).find((m) => m.key === x.key) : null;
    return { ...x, ...(u ? { ad: u.ad, fiyat: u.fiyat, foto: u.foto || x.foto } : {}), menude: !!u, bitti: !!u && (tukendiMi(u) || porsiyonYok(u, 'tam')), kalan: u ? stokKalan(u, 'tam') : null };
  });
  // Mutfak bugünün menüsünü gönderdiyse sadece gerçekten pişenler kalır
  if (hazir) urunler = urunler.filter((x) => x.menude);
  if (!urunler.length) return null;
  const bitti = urunler.every((x) => x.bitti);
  const kalan = urunler.filter((x) => !x.bitti);
  const son = kalan.length && kalan.every((x) => x.kalan != null) ? kalan.reduce((t, x) => t + x.kalan, 0) : null;

  // Yarım saatlik ayırtma seçenekleri
  const bas = saatDk(a.saatBas) ?? 660;
  const bitis = saatDk(a.saatSon) ?? 930;
  const saatler = [];
  for (let d = bas; d <= bitis; d += 30) saatler.push(`${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`);

  const dolu = hafta === 'dolu';
  return {
    tur, yarin, tarih, hazir, urunler, bitti, dolu, saatler, foto: a.foto || null,
    baslik: { her: a.herBaslik, yarin: a.yarinBaslik, bugun: a.bugunBaslik }[tur],
    alt: bitti ? 'Bugünlük tükendi, haftaya bekleriz.'
      : dolu && yarin ? 'Ayırtmalar doldu, ilginize teşekkürler.'
        : son != null ? `Son ${son} porsiyon kaldı! Mevsim salata fiyata dahil.`
          : { her: a.herAlt, yarin: a.yarinAlt, bugun: a.bugunAlt }[tur],
    ayirtilir: yarin && !dolu && saatler.length > 0,
    dugme: yarin && !dolu ? 'Hemen ayırt' : hazir && !bitti ? 'Sipariş ver' : '',
    ayirtGunu: GUN_ADLARI[(gun + 6) % 7],
  };
}

export const NASIL = [
  { id: 'restoran', ad: 'Restoranda yiyeceğim', soru: 'Saat kaçta gelirsiniz?', mesaj: 'Restoranda yiyeceğim' },
  { id: 'paket', ad: 'Paket gönderin', soru: 'Saat kaçta gelsin?', mesaj: 'Paket gönderin' },
  { id: 'gelal', ad: 'Gelip alacağım', soru: 'Saat kaçta alırsınız?', mesaj: 'Paket, gelip alacağım' },
];
export function ayirtHatalari(f) {
  const h = {};
  if (!Object.values(f.adet).some((n) => n > 0)) h.adet = 'Hamsi tava mı, buğulama mı? Birini seçin';
  if (!f.nasil) h.nasil = 'Birini seçin';
  if (!f.saat) h.saat = 'Saat seçin';
  if (f.nasil === 'paket' && !f.adres.trim()) h.adres = 'Adresinizi yazın';
  if (!f.ad.trim()) h.ad = 'İsminizi yazın';
  return h;
}
// Sipariş mesajıyla aynı biçim: emoji yok, başlıklar *kalın*
export function ayirtMesaji(f, d) {
  const temiz = (s) => String(s).replace(/[*\n\r]+/g, ' ').trim();
  const gun = new Date(`${d.tarih}T12:00:00+03:00`).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'long' });
  return [
    'Merhaba Perpa Sandviç, Balık Günü için yer ayırtmak istiyorum.',
    '',
    ...d.urunler.filter((u) => f.adet[u.key] > 0).map((u) => `• *${f.adet[u.key]} porsiyon ${temiz(u.ad)}*`),
    '',
    `*Gün:* ${gun}`,
    `*Saat:* ${f.saat}`,
    `*Nasıl:* ${NASIL.find((n) => n.id === f.nasil).mesaj}`,
    ...(f.nasil === 'paket' ? [`*Adres:* ${temiz(f.adres)}`] : []),
    `*İsim:* ${temiz(f.ad)}`,
    '',
    'Onayınızı bekliyorum, teşekkürler',
  ].join('\n');
}
