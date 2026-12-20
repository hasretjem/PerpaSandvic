// Kendi Salatanı Yap: malzeme listesi, fiyat ve sepet kalemi.
// Sipariş Hippos'a "Sade Salata" ürünü (küçük / büyük boy) + seçenekleri olarak gider:
//   - ücretsiz malzemeler ve soslar mutfak için not satırı,
//   - ücretli ekstralar Hippos ürünü (urunId) olarak ayrı satır, fiyatı kasadaki üründen,
//   - menüden eklenen yemek: o yemeğin az porsiyonu (porsiyon: 'az').
import { TL, porsiyonYok, sicakHazirMi, tukendiMi, yeniUid } from './mantik.js';

const G = (ad) => `/salata/${ad}.webp`;

// Hippos'taki ürünler (SALATALAR › Küçük Salata). Sitenin menüsünde yayınlanmadıkları için id ve fiyat burada.
// Hippos'ta Sade Salata'ya seçenek şablonu bağlanırsa aynı adlı seçenekteki fiyat/ürün önceliklidir.
export const HIPPOS = {
  ekstraTavuk: { urunId: 1084, fiyat: 140 },
  ekstraTon: { urunId: 1083, fiyat: 140 },
  sos: { urunId: 1790067065995, fiyat: 65 },
};

// Ücretsiz malzemeler (yuvarlak, dokununca eklenir)
export const UCRETSIZ = [
  { key: 'kivircik', ad: 'Kıvırcık-göbek', kase: G('kivircik-gobek'), yesillik: true, bul: /k[ıi]v[ıi]rc[ıi]k|g[öo]bek/i },
  { key: 'roka', ad: 'Roka', kase: G('roka'), yesillik: true, bul: /roka/i },
  { key: 'maydanoz', ad: 'Maydanoz', kase: G('maydanoz'), yesillik: true, bul: /maydanoz/i },
  { key: 'misir', ad: 'Mısır', kase: G('misir'), bul: /m[ıi]s[ıi]r/i },
  { key: 'havuc', ad: 'Havuç', kase: G('havuc'), bul: /havu[çc]/i },
  { key: 'lahana', ad: 'Kırmızı lahana', kase: G('kirmizi-lahana'), bul: /lahana/i },
  { key: 'zeytin', ad: 'Kesik zeytin', kase: G('kesik-zeytin'), bul: /zeytin/i },
  { key: 'kornison', ad: 'Kornişon turşu', kase: G('kornison-tursu'), bul: /korni[şs]on/i },
  { key: 'jalapeno', ad: 'Jalapeno turşu', kase: G('jalapeno-tursu'), bul: /jalap/i },
];

// Ücretli ekstralar (büyük kartlar). hippos: hangi kasa ürünüyle satılır; yoksa "yakında".
export const UCRETLI = [
  { key: 'peynir', ad: 'Beyaz peynir', kase: G('beyaz-peynir'), bul: /beyaz peynir/i },
  { key: 'soya', ad: 'Soya soslu tavuk', kase: G('soya-soslu-tavuk'), bul: /soya/i, hippos: 'ekstraTavuk' },
  { key: 'tiftik', ad: 'Tiftik tavuk', kase: G('tiftik-tavuk'), bul: /tiftik|tavuk/i, hippos: 'ekstraTavuk' },
  { key: 'ton', ad: 'Ton balığı', kase: G('ton-baligi'), bul: /ton/i, hippos: 'ekstraTon' },
  { key: 'sinitzel', ad: 'Şinitzel', kase: G('sinitzel'), bul: /[şs]i?n[ıi]tzel|schn/i },
  { key: 'kofte', ad: 'Köfte', kase: G('kofte'), bul: /k[öo]fte/i },
];

// Soslar (küçük yuvarlak). renk: görseli gelene kadar dairenin rengi
export const SOSLAR = [
  { key: 'yag', ad: 'Zeytinyağı', renk: '#C9A227' },
  { key: 'limon', ad: 'Limon suyu', renk: '#F4D35E' },
  { key: 'nar', ad: 'Nar ekşisi', renk: '#7A1F2B' },
  { key: 'sirke', ad: 'Sirke', renk: '#D9A15B' },
  { key: 'hardal', ad: 'Ballı hardal', renk: '#D4A017', ucretli: true },
  { key: 'binada', ad: 'Bin ada', renk: '#F08A5D', ucretli: true },
  { key: 'fransiz', ad: 'Fransız sos', renk: '#F3E5C3', ucretli: true },
];

// Sade salata (küçük / büyük boy tek satırda): taban fiyat
export function salataTabani(menu) {
  return (menu?.urunler || []).find((u) => u.kat === 'salata' && /sade/i.test(u.ad) && u.porsiyonlar?.length) || null;
}

// Sade Salata'nın seçenek şablonlarında aynı adlı seçenek varsa (Hippos › Web Menü) onu kullan
function secenekBul(taban, ad) {
  const k = String(ad).toLocaleLowerCase('tr-TR');
  for (const g of taban?.secenekler || []) {
    const o = g.secenekler.find((x) => String(x.ad).toLocaleLowerCase('tr-TR') === k);
    if (o) return o;
  }
  return null;
}

// Ekranda gösterilecek ücretli kalemler: önce bugünün menüsündeki zeytinyağlılar (az porsiyon), sonra ekstralar
export function ucretliListe(menu) {
  const taban = salataTabani(menu);
  const menudekiler = sicakHazirMi(menu)
    ? (menu?.urunler || []).filter((u) => u.kat === 'sicak' && u.alt === 'zeytinyagli' && u.azFiyat).map((u) => ({
      key: `m:${u.key}`, ad: u.ad, foto: u.foto, fiyat: Number(u.azFiyat), menuKey: u.key, menu: true,
      tukendi: tukendiMi(u) || porsiyonYok(u, 'az'),
    }))
    : [];
  const ekstralar = UCRETLI.map((x) => {
    const o = secenekBul(taban, x.ad);
    const h = x.hippos ? HIPPOS[x.hippos] : null;
    const urunId = o?.urunId ?? h?.urunId ?? null;
    const fiyat = o ? Number(o.fiyat) || 0 : h?.fiyat ?? null;
    return { ...x, foto: o?.foto || x.kase, fiyat, urunId, yakinda: fiyat == null || urunId == null };
  });
  return [...menudekiler, ...ekstralar];
}

export function sosListe(menu) {
  const taban = salataTabani(menu);
  return SOSLAR.map((s) => {
    if (!s.ucretli) return { ...s, fiyat: 0, urunId: null };
    const o = secenekBul(taban, s.ad);
    return { ...s, fiyat: o ? Number(o.fiyat) || 0 : HIPPOS.sos.fiyat, urunId: o?.urunId ?? HIPPOS.sos.urunId };
  });
}

// secim: { boy, ucretsiz: Set/[key], ucretli: [key], soslar: [key] }
export function salataFiyat(menu, secim) {
  const taban = salataTabani(menu);
  const p = taban?.porsiyonlar.find((x) => x.key === secim.boy);
  let t = Number(p?.fiyat) || 0;
  const ul = ucretliListe(menu);
  (secim.ucretli || []).forEach((k) => { t += Number(ul.find((x) => x.key === k)?.fiyat) || 0; });
  const sl = sosListe(menu);
  (secim.soslar || []).forEach((k) => { t += Number(sl.find((x) => x.key === k)?.fiyat) || 0; });
  return Math.round(t * 100) / 100;
}

export function salataKalemi(menu, secim, not) {
  const taban = salataTabani(menu);
  const p = taban.porsiyonlar.find((x) => x.key === secim.boy);
  const ul = ucretliListe(menu);
  const sl = sosListe(menu);
  const malz = UCRETSIZ.filter((m) => secim.ucretsiz.includes(m.key)).map((m) => m.ad);
  const ucretli = (secim.ucretli || []).map((k) => ul.find((x) => x.key === k)).filter(Boolean);
  const soslar = (secim.soslar || []).map((k) => sl.find((x) => x.key === k)).filter(Boolean);
  const ekler = [];
  if (malz.length) ekler.push({ grupId: 'salata', grup: 'Malzemeler', id: 'malzeme', ad: malz.join(', '), urunId: null, fiyat: 0, adet: 1 });
  if (ucretli.length) ekler.push({ grupId: 'salata', grup: 'Ekstra', id: 'ekstra-not', ad: ucretli.map((x) => x.ad).join(', '), urunId: null, fiyat: 0, adet: 1, not: true });
  ucretli.forEach((x) => {
    if (x.menu) {
      // Hippos az porsiyon ürününü satar (ana ürünün id'si + porsiyon 'az')
      ekler.push({ grupId: 'salata', grup: 'Menüden', id: x.key, ad: x.ad, urunId: Number(String(x.menuKey).replace(/^p:/, '')) || null, porsiyon: 'az', menuKey: x.menuKey, fiyat: x.fiyat, adet: 1 });
    } else ekler.push({ grupId: 'salata', grup: 'Ekstra', id: x.key, ad: x.ad, urunId: x.urunId, fiyat: x.fiyat, adet: 1 });
  });
  if (soslar.length) ekler.push({ grupId: 'salata', grup: 'Sos', id: 'sos-not', ad: soslar.map((x) => x.ad).join(', '), urunId: null, fiyat: 0, adet: 1, not: true });
  soslar.filter((x) => x.ucretli).forEach((x) => ekler.push({ grupId: 'salata', grup: 'Sos', id: x.key, ad: x.ad, urunId: x.urunId, fiyat: x.fiyat, adet: 1 }));
  return {
    uid: yeniUid(), tip: 'urun', salata: true, key: taban.key, porsiyon: secim.boy,
    ad: `Kendi salatan (${secim.boy === 'buyuk' ? 'Büyük' : 'Küçük'} kase)`,
    ekler,
    birim: salataFiyat(menu, secim), adet: 1, not: (not || '').trim(),
  };
}

// Sepette / mesajda okunacak kısa içerik
export function salataOzet(k) {
  const e = k.ekler || [];
  const bul = (g) => e.filter((x) => x.grup === g && !x.urunId && x.fiyat === 0).map((x) => x.ad).join(', ');
  return [bul('Malzemeler'), bul('Ekstra') && `+ ${bul('Ekstra')}`, bul('Sos') && `Sos: ${bul('Sos')}`].filter(Boolean).join(' · ');
}

// Menü tazelenince fiyatlar güncellenir; taban ya da menüdeki yemek kalktıysa satır düşer
export function salataTazele(k, menu) {
  const taban = salataTabani(menu);
  const p = taban?.porsiyonlar.find((x) => x.key === k.porsiyon);
  if (!p) return null;
  const ekler = (k.ekler || []).map((e) => {
    if (e.menuKey) {
      const u = menu.urunler.find((x) => x.key === e.menuKey);
      return u?.azFiyat ? { ...e, fiyat: Number(u.azFiyat) } : null;
    }
    return e;
  });
  if (ekler.some((x) => x == null)) return null;
  return { ...k, key: taban.key, ekler, birim: Math.round((Number(p.fiyat) + ekler.reduce((t, e) => t + e.fiyat * e.adet, 0)) * 100) / 100 };
}

