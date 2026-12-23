// Kendi Salatanı Yap: malzeme listesi, fiyat ve sepet kalemi.
// Sipariş Hippos'a "Sade Salata" ürünü (küçük / büyük boy) + seçenekleri olarak gider:
//   - ücretsiz malzemeler ve soslar mutfak için not satırı,
//   - ücretli ekstralar Hippos ürünü (urunId) olarak ayrı satır, fiyatı kasadaki üründen,
//   - menüden eklenen yemek: o yemeğin az porsiyonu (porsiyon: 'az').
import { TL, porsiyonYok, sicakHazirMi, stokKalan, tukendiMi, yeniUid } from './mantik.js';

const G = (ad) => `/salata/${ad}.webp`;
const GK = (ad) => `/salata/${ad}.webp?v=7`; // kase katları: tam boyutlu, sürüm değişince yenisi çekilir
const GS = (ad) => `/salata/${ad}.webp?v=9`; // seçim görselleri: sürüm değişince telefonlar yenisini çeker
// Ekranda her kelime büyük harfle başlasın (menüden gelen yemek adları da)
const baslik = (ad) => String(ad || '').toLocaleLowerCase('tr-TR').replace(/(^|[\s\-(/])(\S)/g, (_, a, h) => a + h.toLocaleUpperCase('tr-TR'));

// Hippos'taki ürünler (SALATALAR › Küçük Salata). Sitenin menüsünde yayınlanmadıkları için id ve fiyat burada.
// Hippos'ta Sade Salata'ya seçenek şablonu bağlanırsa aynı adlı seçenekteki fiyat/ürün önceliklidir.
export const HIPPOS = {
  ekstraTavuk: { urunId: 1084, fiyat: 140 },
  ekstraTon: { urunId: 1083, fiyat: 140 },
  sos: { urunId: 1790067065995, fiyat: 65 },
};

// Hippos'tan yüklenen fotoğraf adı → site yolu ('/salata/…' gibi tam yollar olduğu gibi kalır)
const fy = (f) => (!f ? null : /^(https?:)?\/\//.test(f) || f.startsWith('/') ? f : `/foto/${f}`);

// Ücretsiz malzemeler: Hippos › Web Menü › Kendi Salatanı Yap'tan (menu.salata), yoksa aşağıdaki liste
export function ucretsizListe(menu) {
  const l = menu?.salata?.ucretsiz;
  if (Array.isArray(l)) return l.map((x) => ({ ...x, secim: fy(x.secim), kat: fy(x.kat), kase: null, katSira: Number.isFinite(Number(x.katSira)) ? Number(x.katSira) : 99 }));
  return UCRETSIZ.map((x) => ({ ...x, katSira: katSirasi(x.key) }));
}

// Ücretsiz malzemeler (yuvarlak, dokununca eklenir)
export const UCRETSIZ = [
  { key: 'kivircik', secim: GS('secim-kivircik'), kat: GK('kat-kivircik'), ad: 'Kıvırcık-Göbek', kase: G('kivircik-gobek'), yesillik: true, bul: /k[ıi]v[ıi]rc[ıi]k|g[öo]bek/i },
  { key: 'roka', secim: GS('secim-roka'), kat: GK('kat-roka'), ad: 'Roka', kase: G('roka'), yesillik: true, bul: /roka/i },
  { key: 'maydanoz', secim: GS('secim-maydanoz'), kat: GK('kat-maydanoz'), ad: 'Maydanoz', kase: G('maydanoz'), yesillik: true, bul: /maydanoz/i },
  { key: 'misir', secim: GS('secim-misir'), kat: GK('kat-misir'), ad: 'Mısır', kase: G('misir'), bul: /m[ıi]s[ıi]r/i },
  { key: 'havuc', secim: GS('secim-havuc'), kat: GK('kat-havuc'), ad: 'Havuç', kase: G('havuc'), bul: /havu[çc]/i },
  { key: 'lahana', secim: GS('secim-lahana'), kat: GK('kat-lahana'), ad: 'Kırmızı Lahana', kase: G('kirmizi-lahana'), bul: /lahana/i },
  { key: 'domates', secim: GS('secim-domates'), kat: GK('kat-domates'), ad: 'Domates', kase: null, bul: /domates/i },
  { key: 'salatalik', secim: GS('secim-salatalik'), kat: GK('kat-salatalik'), ad: 'Salatalık', kase: null, bul: /salatal[ıi]k/i },
  { key: 'siyah-zeytin', secim: GS('secim-siyah-zeytin'), kat: GK('kat-siyah-zeytin'), ad: 'Kesik Siyah Zeytin', kase: G('kesik-siyah-zeytin'), bul: /siyah zeytin/i },
  { key: 'yesil-zeytin', secim: GS('secim-yesil-zeytin'), kat: GK('kat-yesil-zeytin'), ad: 'Kesik Yeşil Zeytin', kase: G('kesik-yesil-zeytin'), bul: /ye[şs]il zeytin/i },
  { key: 'kornison', secim: GS('secim-kornison'), kat: GK('kat-kornison'), ad: 'Kornişon Turşu', kase: G('kornison-tursu'), bul: /korni[şs]on/i },
  { key: 'jalapeno', secim: GS('secim-jalapeno'), kat: GK('kat-jalapeno'), ad: 'Jalapeno Turşu', kase: G('jalapeno-tursu'), bul: /jalap/i },
];

// Ücretli ekstralar (büyük kartlar). hippos: hangi kasa ürünüyle satılır; byo: Kendi Sandviçini Yap'taki aynı
// malzemeye bağlı (küçük kase → küçük sandviçteki, büyük kase → büyük sandviçteki ürün ve fiyat).
// Şinitzel ve köfte burada değil: sıcak yemeklerde menüdeyken oradan gelir (menudenUygun).
export const UCRETLI = [
  { key: 'peynir', secim: GS('secim-peynir'), kat: GK('kat-peynir'), ad: 'Beyaz Peynir', kase: G('beyaz-peynir'), bul: /beyaz peynir/i, byo: true },
  { key: 'soya', secim: GS('secim-soya-tavuk'), kat: GK('kat-soya-tavuk'), ad: 'Soya Soslu Tavuk', kase: G('soya-soslu-tavuk'), bul: /soya/i, hippos: 'ekstraTavuk' },
  { key: 'tiftik', secim: GS('secim-tiftik'), kat: GK('kat-tiftik'), ad: 'Tiftik Tavuk', kase: G('tiftik-tavuk'), bul: /tiftik|tavuk/i, hippos: 'ekstraTavuk' },
  { key: 'ton', secim: GS('secim-ton'), kat: GK('kat-ton'), ad: 'Ton Balığı', kase: G('ton-baligi'), bul: /ton/i, hippos: 'ekstraTon' },
  // Kahvaltıdaki yumurta (KAHVALTI › Kahvaltı Çeşitleri): fiyatı ve tükendi durumu oradan, adetle
  { key: 'yumurta', secim: GS('secim-yumurta'), kenarGorsel: GK('yumurta-4-dilim'), kat: null, ad: 'Yumurta', kase: null, bul: /yumurta/i, tabak: true, adetli: true },
];
// Sıcak yemeklerden salataya eklenebilenler: zeytinyağlılar (az porsiyonu olanlar), şinitzel ve köfteler
const SICAKTAN = /[şs]i?n[ıi]tzel|schn[ıi]tzel|k[öo]fte/i;
const sicakKase = (ad) => (/[şs]i?n[ıi]tzel|schn/i.test(ad) ? G('sinitzel') : /k[öo]fte/i.test(ad) ? G('kofte') : null);
// Kasedeki sabit kat sırası (alttan üste); seçim sırası değiştirmez. Menüden gelenler ücretlilerin sonunda, soslar en üstte.
export const KAT_SIRASI = ['kivircik', 'roka', 'maydanoz', 'lahana', 'havuc', 'domates', 'salatalik', 'misir', 'siyah-zeytin', 'yesil-zeytin', 'kornison', 'jalapeno', 'peynir', 'soya', 'tiftik', 'ton', 'yumurta', 'sinitzel'];
export const katSirasi = (key, ad = '') => {
  const i = KAT_SIRASI.indexOf(key);
  if (i >= 0) return i;
  if (/[şs]i?n[ıi]tzel|schn/i.test(ad)) return KAT_SIRASI.indexOf('sinitzel');
  return KAT_SIRASI.length; // menüden gelen diğer yemekler
};
export const adetliMi = (x) => !!x?.menu && /k[öo]fte/i.test(x.ad || '');
const adetOf = (secim, k) => Math.max(1, Number(secim.adetler?.[k]) || 1);
const salataBoyu = (boy) => (boy === 'buyuk' ? 'buyuk' : 'normal');

// Soslar (küçük yuvarlak). renk: görseli gelene kadar dairenin rengi
export const SOSLAR = [
  { key: 'yag', secim: GS('secim-sos-zeytinyagi'), kase: G('sos-zeytinyagi'), ad: 'Zeytinyağı', renk: '#C9A227' },
  { key: 'limon', secim: GS('secim-sos-limon'), kase: G('sos-limon'), ad: 'Limon Suyu', renk: '#F4D35E' },
  { key: 'nar', secim: GS('secim-sos-nar'), kase: G('sos-nar'), ad: 'Nar Ekşisi', renk: '#7A1F2B' },
  { key: 'sirke', secim: GS('secim-sos-sirke'), kase: G('sos-sirke'), ad: 'Sirke', renk: '#D9A15B' },
  { key: 'hardal', secim: GS('secim-sos-hardal'), kase: G('sos-hardal'), ad: 'Ballı Hardal', renk: '#D4A017', ucretli: true },
  { key: 'binada', secim: GS('secim-sos-binada'), kase: G('sos-binada'), ad: 'Bin Ada', renk: '#F08A5D', ucretli: true },
  { key: 'fransiz', secim: GS('secim-sos-fransiz'), kase: G('sos-fransiz'), ad: 'Fransız Sos', renk: '#F3E5C3', ucretli: true },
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

// Hazırlanmış görseli olan menü yemekleri (Hippos'taki Salata Ayarları'nın varsayılanıyla aynı).
// Hippos yemek satırına görsel yüklenmişse o geçer; Hippos eski sürümle yayınlasa da bunlar görünür.
const MENU_GORSEL = [
  [/enginar/i, { secim: '/salata/secim-menu-enginar.webp?v=1', kenar: '/salata/menu-enginar-1.webp?v=1', kenarBoy: 29 }],
  [/kad[ıi]nbudu/i, { secim: '/salata/secim-menu-kadinbudu.webp?v=1', kenar: '/salata/menu-kadinbudu-1.webp?v=1', kenarBoy: 33 }],
  [/f[ıi]r[ıi]n.*tavuk|pirzola/i, { secim: '/salata/secim-menu-firin-tavuk.webp?v=1', kenar: '/salata/menu-firin-tavuk-1.webp?v=1', kenarBoy: 34 }],
  [/[şs]i?n[ıi]t[sz]el|schn[ıi]tzel/i, { secim: '/salata/secim-menu-sinitsel.webp?v=1', kenar: '/salata/menu-sinitsel-1.webp?v=1', kenarBoy: 42 }],
  [/ev k[öo]fte/i, { secim: '/salata/secim-menu-ev-koftesi.webp?v=1', kenar: '/salata/kofte-6-dilim.webp?v=7', kenarBoy: 38 }],
  // Az porsiyonlu zeytinyağlılar: kasenin ortasına dökülmüş tam kat (ton balığı gibi), sosların altında
  [/pancar/i, { secim: '/salata/secim-menu-pancar.webp?v=1', kat: '/salata/menu-kat-pancar.webp?v=1' }],
  [/br[üu]ksel/i, { kat: '/salata/menu-kat-bruksel.webp?v=1' }],
  [/mercimek/i, { kat: '/salata/menu-kat-mercimek.webp?v=1' }],
];
const menuGorsel = (ad) => (MENU_GORSEL.find(([r]) => r.test(ad || '')) || [null, {}])[1];

// Ekranda gösterilecek ücretli kalemler: önce salatanın sabit ekstraları (peynir, ton, tavuk...), sonra bugünün menüsünden gelenler
export function ucretliListe(menu, boy = 'kucuk') {
  const taban = salataTabani(menu);
  // Hippos › Salata Ayarları › Menüden eklenebilen yemekler (yoksa eski kural: zeytinyağlılar + köfte/şinitzel)
  const ayarMenuden = Array.isArray(menu?.salata?.menuden) ? new Map(menu.salata.menuden.map((x) => [x.urunKey, x])) : null;
  const menudekiler = sicakHazirMi(menu)
    ? (menu?.urunler || []).filter((u) => u.kat === 'sicak' && (ayarMenuden ? ayarMenuden.has(u.key) : ((u.alt === 'zeytinyagli' && u.azFiyat) || SICAKTAN.test(u.ad)))).map((u) => {
      const ay = ayarMenuden?.get(u.key) || {};
      const mg = menuGorsel(u.ad);
      // Hippos'un yolladığı görsel yoksa hazırlanmış görsel (yüklenen yeni görsel her zaman önce gelir)
      const adetli0 = ayarMenuden ? !!ay.adetli : /k[öo]fte/i.test(u.ad);
      // Porsiyonlu yemekte eski hazır köşe yığını (/salata/menu-…) artık kullanılmaz: dökülmüş kat geçer
      const ayKenar = !adetli0 && String(ay.kenar || '').startsWith('/salata/menu-') ? null : ay.kenar;
      const kat = ay.kat || (!adetli0 && !ayKenar ? mg.kat : null);
      const e = { ...ay, secim: ay.secim || mg.secim, kat, kenar: ayKenar || (kat ? null : mg.kenar), kenarBoy: ayKenar ? ay.kenarBoy : (ay.kenarBoy || mg.kenarBoy) };
      const sinitzel = /[şs]i?n[ıi]tzel|schn/i.test(u.ad);
      const kofte = /k[öo]fte/i.test(u.ad) && !/kad[ıi]nbudu/i.test(u.ad);
      const adetli = ayarMenuden ? !!e.adetli : /k[öo]fte/i.test(u.ad);
      // Adetle satılan: tam fiyat adet başına; diğerleri az porsiyon (yoksa tam)
      const porsiyon = !adetli && u.azFiyat ? 'az' : 'tam';
      return {
        key: `m:${u.key}`, ad: baslik(u.ad), foto: fy(e.secim) || (sinitzel ? GS('secim-sinitzel') : null) || u.foto || sicakKase(u.ad), kase: sicakKase(u.ad) || u.foto,
        kat: fy(e.kat) || (sinitzel && !e.kenar ? GK('kat-sinitzel') : null),
        kenarGorsel: fy(e.kenar) || (kofte ? GK('kofte-6-dilim') : null), kenarBoy: Number(e.kenarBoy) || (kofte ? 38 : null),
        fiyat: Number(porsiyon === 'az' ? u.azFiyat : u.fiyat), menuKey: u.key, porsiyon, menu: true,
        tukendi: tukendiMi(u) || porsiyonYok(u, porsiyon), stok: stokKalan(u, porsiyon),
        adetli,
      };
    })
    : [];
  const ayarli = menu?.salata?.ucretli;
  // Hippos eski sürümle yayınladıysa görseli eksik kalan malzemeye sitedeki görsel
  const VARS = { 'yaprak-sarma': { secim: '/salata/secim-yaprak-sarma.webp?v=1', kenar: '/salata/yaprak-sarma-1.webp?v=1', kenarBoy: 36 } };
  const ekstralar = Array.isArray(ayarli) ? ayarli.map((h) => {
    const x = { ...(VARS[h.key] || {}), ...Object.fromEntries(Object.entries(h).filter(([, v]) => v != null && v !== '')) };
    const b = boy === 'buyuk' && x.urunIdBuyuk != null;
    const urunId = b ? x.urunIdBuyuk : x.urunId;
    const fiyat = b ? x.fiyatBuyuk : x.fiyat;
    const stok = b ? x.stokBuyuk : x.stok;
    return {
      key: x.key, ad: x.ad, foto: fy(x.secim) || fy(x.urunFoto), kat: fy(x.kat), kase: null, kenarGorsel: fy(x.kenar), kenarBoy: Number(x.kenarBoy) || null,
      adetli: !!x.adetli, fiyat: fiyat ?? null, urunId: urunId ?? null, salataKey: x.key,
      stok: Number.isFinite(stok) ? stok : null, tukendi: tukendiMi(x) || stok === 0, yakinda: fiyat == null || urunId == null,
      katSira: Number.isFinite(Number(x.katSira)) ? Number(x.katSira) : KAT_SIRASI.length - 1,
    };
  }) : UCRETLI.map((x) => {
    if (x.tabak) {
      const m = (menu?.tabak?.malzemeler || []).find((t) => x.bul.test(t.ad || ''));
      const fiyat = m ? Number(m.fiyat) : null;
      return { ...x, foto: x.secim || x.kase || m?.foto || null, kenarGorsel: x.kenarGorsel || m?.foto || null, fiyat, urunId: m?.id ?? null, tabakKey: m?.key || null, stok: stokKalan(m, 'tam'), tukendi: tukendiMi(m) || stokKalan(m, 'tam') === 0, yakinda: fiyat == null || m?.id == null };
    }
    if (x.byo) {
      const m = (menu?.byo?.malzemeler || []).find((b) => x.bul.test(b.ad || ''));
      const b = salataBoyu(boy);
      const fiyat = m?.fiyat?.[b];
      const urunId = m?.id?.[b];
      return { ...x, foto: x.secim || x.kase, fiyat: fiyat ?? null, urunId: urunId ?? null, byoKey: m?.key || null, tukendi: tukendiMi(m), yakinda: fiyat == null || urunId == null };
    }
    const o = secenekBul(taban, x.ad);
    const h = x.hippos ? HIPPOS[x.hippos] : null;
    const urunId = o?.urunId ?? h?.urunId ?? null;
    const fiyat = o ? Number(o.fiyat) || 0 : h?.fiyat ?? null;
    return { ...x, foto: x.secim || o?.foto || x.kase, fiyat, urunId, yakinda: fiyat == null || urunId == null };
  });
  return [...ekstralar, ...menudekiler];
}

export function sosListe(menu) {
  const ayarli = menu?.salata?.soslar;
  if (Array.isArray(ayarli)) {
    return ayarli.map((x) => ({ key: x.key, ad: x.ad, secim: fy(x.secim), kase: fy(x.kat), ucretli: !!x.ucretli, fiyat: x.ucretli ? (x.fiyat ?? null) : 0, urunId: x.ucretli ? (x.urunId ?? null) : null }));
  }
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
  const ul = ucretliListe(menu, secim.boy);
  (secim.ucretli || []).forEach((k) => { t += (Number(ul.find((x) => x.key === k)?.fiyat) || 0) * adetOf(secim, k); });
  const sl = sosListe(menu);
  (secim.soslar || []).forEach((k) => { t += Number(sl.find((x) => x.key === k)?.fiyat) || 0; });
  return Math.round(t * 100) / 100;
}

export function salataKalemi(menu, secim, not) {
  const taban = salataTabani(menu);
  const p = taban.porsiyonlar.find((x) => x.key === secim.boy);
  const ul = ucretliListe(menu, secim.boy);
  const sl = sosListe(menu);
  const malz = ucretsizListe(menu).filter((m) => secim.ucretsiz.includes(m.key)).map((m) => m.ad);
  const ucretli = (secim.ucretli || []).map((k) => ul.find((x) => x.key === k)).filter(Boolean);
  const soslar = (secim.soslar || []).map((k) => sl.find((x) => x.key === k)).filter(Boolean);
  const ekler = [];
  if (malz.length) ekler.push({ grupId: 'salata', grup: 'Malzemeler', id: 'malzeme', ad: malz.join(', '), urunId: null, fiyat: 0, adet: 1 });
  if (ucretli.length) ekler.push({ grupId: 'salata', grup: 'Ekstra', id: 'ekstra-not', ad: ucretli.map((x) => (adetOf(secim, x.key) > 1 ? `${x.ad} ×${adetOf(secim, x.key)}` : x.ad)).join(', '), urunId: null, fiyat: 0, adet: 1, not: true });
  ucretli.forEach((x) => {
    if (x.menu) {
      // Hippos az porsiyon ürününü satar (ana ürünün id'si + porsiyon 'az')
      ekler.push({ grupId: 'salata', grup: 'Menüden', id: x.key, ad: x.ad, urunId: Number(String(x.menuKey).replace(/^p:/, '')) || null, ...(x.porsiyon === 'az' ? { porsiyon: 'az' } : {}), menuKey: x.menuKey, fiyat: x.fiyat, adet: adetOf(secim, x.key) });
    } else ekler.push({ grupId: 'salata', grup: 'Ekstra', id: x.key, ad: x.ad, urunId: x.urunId, ...(x.byoKey ? { byoKey: x.byoKey } : {}), ...(x.tabakKey ? { tabakKey: x.tabakKey } : {}), ...(x.salataKey ? { salataKey: x.salataKey } : {}), fiyat: x.fiyat, adet: adetOf(secim, x.key) });
  });
  if (soslar.length) ekler.push({ grupId: 'salata', grup: 'Sos', id: 'sos-not', ad: soslar.map((x) => x.ad).join(', '), urunId: null, fiyat: 0, adet: 1, not: true });
  soslar.filter((x) => x.ucretli).forEach((x) => ekler.push({ grupId: 'salata', grup: 'Sos', id: x.key, ad: x.ad, urunId: x.urunId, fiyat: x.fiyat, adet: 1 }));
  return {
    uid: yeniUid(), tip: 'urun', salata: true, key: taban.key, porsiyon: secim.boy,
    ad: `Kendi Salatan (${secim.boy === 'buyuk' ? 'Büyük' : 'Küçük'} Kase)`,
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
      if (!u) return null;
      if (e.porsiyon === 'az') return u.azFiyat ? { ...e, fiyat: Number(u.azFiyat) } : null;
      return { ...e, fiyat: Number(u.fiyat) };
    }
    if (e.tabakKey) {
      const m = (menu.tabak?.malzemeler || []).find((x) => x.key === e.tabakKey);
      return m ? { ...e, fiyat: Number(m.fiyat), urunId: m.id ?? e.urunId } : null;
    }
    if (e.byoKey) {
      const m = (menu.byo?.malzemeler || []).find((x) => x.key === e.byoKey);
      const b = salataBoyu(k.porsiyon);
      return m?.fiyat?.[b] != null ? { ...e, fiyat: Number(m.fiyat[b]), urunId: m.id?.[b] ?? e.urunId } : null;
    }
    return e;
  });
  if (ekler.some((x) => x == null)) return null;
  return { ...k, key: taban.key, ekler, birim: Math.round((Number(p.fiyat) + ekler.reduce((t, e) => t + e.fiyat * e.adet, 0)) * 100) / 100 };
}

