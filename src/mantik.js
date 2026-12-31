// Ekrandan bağımsız, test edilebilir hesaplar: fiyat, sepet, doğrulama, WhatsApp mesajı.
import { TEK_ETIKET, kimeGruplari } from './grup.js';
import { salataOzet, salataTazele } from './salata.js';

export const TL = (n) => `${(Math.round((Number(n) || 0) * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺`;

export const yeniUid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// ---- Kendi sandviçini yap ----
export function byoFiyat(byo, boy, ekmekKey, secim) {
  if (!byo) return 0;
  const ekmek = byo.ekmekler.find((e) => e.key === ekmekKey);
  let t = Number(ekmek?.fiyat?.[boy]) || 0;
  Object.entries(secim || {}).forEach(([key, adet]) => {
    const m = byo.malzemeler.find((x) => x.key === key);
    t += (Number(m?.fiyat?.[boy]) || 0) * (Number(adet) || 0);
  });
  return Math.round(t * 100) / 100;
}

export function byoKalemi(byo, boy, ekmekKey, secim, not) {
  const ekmek = byo.ekmekler.find((e) => e.key === ekmekKey);
  const malzemeler = Object.entries(secim)
    .filter(([, a]) => a > 0)
    .map(([key, adet]) => ({ key, ad: byo.malzemeler.find((m) => m.key === key)?.ad || key, adet }));
  return {
    uid: yeniUid(),
    tip: 'byo',
    ad: `Kendi sandviçin (${boy === 'buyuk' ? 'Büyük' : 'Küçük'})`,
    boy,
    ekmek: { key: ekmekKey, ad: ekmek?.ad || '' },
    malzemeler,
    birim: byoFiyat(byo, boy, ekmekKey, secim),
    adet: 1,
    not: (not || '').trim(),
  };
}

// ---- Kendi kahvaltı tabağını yap ----
export function tabakFiyat(tabak, secim) {
  if (!tabak) return 0;
  let t = 0;
  Object.entries(secim || {}).forEach(([key, adet]) => {
    const m = tabak.malzemeler.find((x) => x.key === key);
    t += (Number(m?.fiyat) || 0) * (Number(adet) || 0);
  });
  return Math.round(t * 100) / 100;
}

// Sahanda, omlet, menemen: sayfanın altında "Yanına ne alırsınız?" kahvaltılıkları çıkar (Hasret, 31 Aralık)
export const yanindaKahvaltiMi = (menu, u) => !!menu?.tabak?.malzemeler?.length && !!u && u.tip === 'urun'
  && (u.kat === 'sahanda' || (u.kat === 'kahvalti' && ['sahanda', 'omlet', 'menemen'].includes(u.alt)));
// Seçildikten sonra tükenen kahvaltılık seçimden düşer
export const tukenensiz = (tabak, secim) => Object.fromEntries(Object.entries(secim).filter(([k, a]) => a > 0 && !tukendiMi(tabak?.malzemeler?.find((m) => m.key === k))));

export function tabakKalemi(tabak, secim, not) {
  const malzemeler = Object.entries(secim)
    .filter(([, a]) => a > 0)
    .map(([key, adet]) => ({ key, ad: tabak.malzemeler.find((m) => m.key === key)?.ad || key, adet }));
  return {
    uid: yeniUid(), tip: 'tabak', ad: 'Kendi kahvaltı tabağın', malzemeler,
    birim: tabakFiyat(tabak, secim), adet: 1, not: (not || '').trim(),
  };
}

// ---- Sepet ----
export const BOY_ADI = { normal: 'Küçük ekmek', buyuk: 'Büyük ekmek' };
const sade = (k) => !k.not && !(k.ekstralar || []).length && !(k.secimler || []).length && !(k.ekler || []).length;
const menuKalemiMi = (k) => k.tip === 'urun' || k.tip === 'sandvic';

// porsiyon: yemeklerde 'tam'|'az', online sandviçlerde ekmek boyu 'normal'|'buyuk'
// salatalarda (porsiyonlar listesi olan ürünler) 'kucuk'|'buyuk'
export const porsiyonBul = (urun, porsiyon) => (urun.porsiyonlar || []).find((x) => x.key === porsiyon) || null;
export function urunBirim(urun, porsiyon) {
  if (urun.tip === 'sandvic') return Number(urun.boylar?.[porsiyon]?.fiyat) || 0;
  if (urun.porsiyonlar?.length) return Number(porsiyonBul(urun, porsiyon)?.fiyat) || 0;
  return porsiyon === 'az' && urun.azFiyat ? Number(urun.azFiyat) : Number(urun.fiyat);
}
// Adet satılan ürün (Hippos'ta birimi "adet"): fiyat 1 adet içindir, görseldeki sayı servis örneğidir
export const adetliMi = (u) => !!u?.adet && u.tip !== 'sandvic' && !u.porsiyonlar?.length && !u.azFiyat;
const kalemAdi = (urun, porsiyon) => {
  if (urun.tip === 'sandvic') return `${urun.ad} (${BOY_ADI[porsiyon] || porsiyon})`;
  if (urun.porsiyonlar?.length) return `${urun.ad} (${porsiyonBul(urun, porsiyon)?.ad || porsiyon})`;
  return porsiyon === 'az' ? `${urun.ad} (Az porsiyon)` : urun.ad;
};

export function sepeteEkle(sepet, urun, porsiyon = 'tam', adet = 1, not = '') {
  const temizNot = (not || '').trim();
  const tip = urun.tip === 'sandvic' ? 'sandvic' : 'urun';
  const i = sepet.findIndex((k) => k.tip === tip && k.key === urun.key && k.porsiyon === porsiyon && sade(k) && !temizNot);
  if (i >= 0) return sepet.map((k, j) => (j === i ? { ...k, adet: k.adet + adet } : k));
  return [...sepet, {
    uid: yeniUid(), tip, key: urun.key, porsiyon,
    ...(tip === 'sandvic' ? { boy: porsiyon, secimler: [], ekstralar: [] } : {}),
    ad: kalemAdi(urun, porsiyon),
    ...(adetliMi(urun) ? { adetli: true } : {}),
    birim: urunBirim(urun, porsiyon), adet, not: temizNot,
  }];
}

// ---- Sandviç sayfasındaki ekmek kartları (Hippos › Menü Düzenleme › Online sandviçler) ----
// Eski yayınlanmış menüde ekmekKartlari yoksa Kendi Sandviçini Yap ekmeklerinden üretilir.
const EKMEK_VARSAYILAN = [
  { kod: 'buyuk-beyaz', boy: 'buyuk', tur: 'beyaz', ad: 'Büyük Beyaz Baget Ekmeği', kisa: 'Büyük Beyaz' },
  { kod: 'buyuk-kepek', boy: 'buyuk', tur: 'kepek', ad: 'Domatesli Fesleğenli Tam Tahıllı Baget Ekmeği', kisa: 'Büyük Tam Tahıllı' },
  { kod: 'normal-beyaz', boy: 'normal', tur: 'beyaz', ad: 'Küçük Beyaz Baget Ekmeği', kisa: 'Küçük Beyaz' },
  { kod: 'normal-kepek', boy: 'normal', tur: 'kepek', ad: 'Küçük Kepek Baget Ekmeği', kisa: 'Küçük Kepek' },
];
export function ekmekKartlari(menu, urun) {
  let liste = Array.isArray(menu?.ekmekKartlari) && menu.ekmekKartlari.length ? menu.ekmekKartlari : null;
  if (!liste) {
    const tur = (e) => (/kepek|tah[ıi]l/i.test(`${e.key} ${e.ad}`) ? 'kepek' : 'beyaz');
    liste = EKMEK_VARSAYILAN.map((k) => {
      const e = (menu?.byo?.ekmekler || []).find((x) => tur(x) === k.tur && x.fiyat?.[k.boy] != null);
      return { ...k, ekmekKey: e?.key || null, foto: null };
    });
  }
  return liste.filter((k) => !urun || urun.boylar?.[k.boy]);
}

// Online sandviç: soru cevapları ve ekstra malzemelerle; ekmek: seçilen ekmek kartı
// cikar: müşterinin çıkardığı malzeme adları (fiyat düşmez); mutfak görsün diye nota da yazılır
export function sandvicKalemi(urun, boy, secimler, ekstralar, byo, not, ekmek, cikar = []) {
  const ek = Object.entries(ekstralar || {}).filter(([, a]) => a > 0).map(([key, adet]) => {
    const m = (byo?.malzemeler || []).find((x) => x.key === key);
    return { key, ad: m?.ad || key, adet, fiyat: Number(m?.fiyat?.[boy]) || 0 };
  });
  const birim = urunBirim(urun, boy) + ek.reduce((t, e) => t + e.fiyat * e.adet, 0);
  return {
    uid: yeniUid(), tip: 'sandvic', key: urun.key, porsiyon: boy, boy,
    ...(ekmek ? { ekmek: { key: ekmek.ekmekKey || null, kod: ekmek.kod, ad: ekmek.kisa || ekmek.ad } } : {}),
    ad: ekmek ? `${urun.ad} (${ekmek.kisa || ekmek.ad})` : kalemAdi(urun, boy),
    secimler: (urun.sorular || []).map((q) => {
      const sec = q.secenekler.find((o) => o.id === Number(secimler?.[q.index])) || q.secenekler[0];
      return { index: q.index, soru: q.soru, id: sec.id, ad: sec.ad };
    }),
    ekstralar: ek.map(({ key, ad, adet }) => ({ key, ad, adet })),
    ...(cikar.length ? { cikar: [...cikar] } : {}),
    birim: Math.round(birim * 100) / 100, adet: 1,
    not: [cikar.length ? `Çıkar: ${cikar.join(', ')}` : '', (not || '').trim()].filter(Boolean).join(' · '),
  };
}

// Sandviç kalemini sepete koyar; aynı sandviç + aynı ekmek + aynı ekstralar/not varsa adedi artar
const imza = (k) => JSON.stringify([k.key, k.boy, k.ekmek?.kod || '', k.secimler || [], k.ekstralar || [], k.not || '']);
export function sepeteSandvicKoy(sepet, kalem, adet = 1) {
  const i = sepet.findIndex((k) => k.tip === 'sandvic' && imza(k) === imza(kalem));
  if (i >= 0) return sepet.map((k, j) => (j === i ? { ...k, adet: k.adet + adet } : k));
  return [...sepet, { ...kalem, adet }];
}
// Bir ürünün sepetteki toplam adedi (porsiyon / ekmek fark etmeksizin)
export const urunSepetAdedi = (sepet, key) => sepet.filter((k) => menuKalemiMi(k) && k.key === key).reduce((t, k) => t + k.adet, 0);

// ---- Seçenek şablonları (ekstralar vb.) ----
// secim: { [grupId]: { [secenekId]: adet } }
export function seciliEkler(urun, secim) {
  const ek = [];
  (urun.secenekler || []).forEach((g) => {
    Object.entries(secim?.[g.id] || {}).forEach(([id, adet]) => {
      const o = g.secenekler.find((x) => String(x.id) === String(id));
      if (o && adet > 0) ek.push({ grupId: g.id, grup: g.ad, id: o.id, ad: o.ad, urunId: o.urunId ?? null, fiyat: Number(o.fiyat) || 0, adet });
    });
  });
  return ek;
}
export const grupSayisi = (secim, g) => Object.values(secim?.[g.id] || {}).reduce((t, a) => t + (Number(a) || 0), 0);
// Kuralları sağlamayan gruplar: { [grupId]: 'mesaj' }
export function secimHatalari(urun, secim) {
  const h = {};
  (urun.secenekler || []).forEach((g) => {
    const n = grupSayisi(secim, g);
    if (n < g.min) h[g.id] = g.min === 1 ? 'Lütfen bir seçim yapın' : `En az ${g.min} seçim yapın`;
    else if (g.max > 0 && n > g.max) h[g.id] = `En çok ${g.max} seçebilirsiniz`;
  });
  return h;
}
export function kuralYazisi(g) {
  if (g.min > 0 && g.max > 0 && g.min === g.max) return `Zorunlu · ${g.min} seçin`;
  if (g.min > 0) return `Zorunlu · en az ${g.min}${g.max > 0 ? `, en çok ${g.max}` : ''}`;
  return g.max > 0 ? `İsteğe bağlı · en çok ${g.max}` : 'İsteğe bağlı';
}
export function urunKalemi(urun, porsiyon, secim, adet = 1, not = '') {
  const ekler = seciliEkler(urun, secim);
  const birim = urunBirim(urun, porsiyon) + ekler.reduce((t, e) => t + e.fiyat * e.adet, 0);
  return {
    uid: yeniUid(), tip: 'urun', key: urun.key, porsiyon,
    ad: kalemAdi(urun, porsiyon),
    ...(adetliMi(urun) ? { adetli: true } : {}),
    ekler,
    birim: Math.round(birim * 100) / 100, adet, not: (not || '').trim(),
  };
}

export function adetDegistir(sepet, uid, fark) {
  return sepet
    .map((k) => (k.uid === uid ? { ...k, adet: k.adet + fark } : k))
    .filter((k) => k.adet > 0);
}

// Menüde aynı ürün+porsiyonun sepetteki toplam adedi (kartlardaki sayaç için)
export function sepettekiAdet(sepet, key, porsiyon = 'tam') {
  return sepet.filter((k) => menuKalemiMi(k) && k.key === key && k.porsiyon === porsiyon).reduce((t, k) => t + k.adet, 0);
}

// Menüden azaltma: sade (notsuz, ekstrasız) satırdan başlayarak bir adet düşer
export function menudenAzalt(sepet, key, porsiyon = 'tam') {
  const adaylar = sepet.filter((k) => menuKalemiMi(k) && k.key === key && k.porsiyon === porsiyon);
  if (!adaylar.length) return sepet;
  const hedef = adaylar.find(sade) || adaylar[adaylar.length - 1];
  return adetDegistir(sepet, hedef.uid, -1);
}

export const sepetToplam = (sepet) => Math.round(sepet.reduce((t, k) => t + k.birim * k.adet, 0) * 100) / 100;
export const sepetAdet = (sepet) => sepet.reduce((t, k) => t + k.adet, 0);

// Menü değişince (fiyat değişti / ürün kalktı) sepeti tazeler
export function sepetiTazele(sepet, menu) {
  if (!menu) return sepet;
  const harita = new Map(menu.urunler.map((u) => [u.key, u]));
  return sepet
    .map((k) => {
      if (k.tip === 'tabak') {
        const secim = Object.fromEntries(k.malzemeler.map((m) => [m.key, m.adet]));
        return menu.tabak ? { ...k, birim: tabakFiyat(menu.tabak, secim) || k.birim } : k;
      }
      if (k.tip === 'byo') {
        const secim = Object.fromEntries(k.malzemeler.map((m) => [m.key, m.adet]));
        return { ...k, birim: byoFiyat(menu.byo, k.boy, k.ekmek.key, secim) || k.birim };
      }
      if (k.salata) return salataTazele(k, menu);
      const u = harita.get(k.key);
      if (!u) return null;
      if (k.tip === 'sandvic') {
        if (!u.boylar?.[k.boy]) return null;
        const ek = (k.ekstralar || []).reduce((t, e) => t + (Number(menu.byo?.malzemeler?.find((m) => m.key === e.key)?.fiyat?.[k.boy]) || 0) * e.adet, 0);
        return { ...k, birim: Math.round((urunBirim(u, k.boy) + ek) * 100) / 100 };
      }
      if (k.porsiyon === 'az' && !u.azFiyat) return null;
      if (u.porsiyonlar?.length && !porsiyonBul(u, k.porsiyon)) return null;
      // Ekstraların fiyatı menüden tazelenir; menüden kalkan ekstra satırdan düşer
      const ekler = (k.ekler || []).map((e) => {
        const o = (u.secenekler || []).find((g) => g.id === e.grupId)?.secenekler.find((x) => String(x.id) === String(e.id));
        return o ? { ...e, fiyat: Number(o.fiyat) || 0 } : null;
      }).filter(Boolean);
      return { ...k, ekler, birim: Math.round((urunBirim(u, k.porsiyon) + ekler.reduce((t, e) => t + e.fiyat * e.adet, 0)) * 100) / 100 };
    })
    .filter(Boolean);
}

// ---- Doğrulama ----
export const telefonTemiz = (t) => (t || '').replace(/\D/g, '');
// Otomatik doldurmadan ya da elle her biçimde gelebilir: +90 534…, 0090534…, 90 0534…, (0534) 591 24 06…
// Ülke kodu ve baştaki sıfırlar atılır, geriye 5 ile başlayan 10 hane kalmalı.
export function telefonCekirdek(t) {
  let d = telefonTemiz(t);
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('90') && d.length > 10) d = d.slice(2);
  d = d.replace(/^0+/, '');
  return d.slice(0, 10);
}
export function telefonGecerli(t) {
  return /^5\d{9}$/.test(telefonCekirdek(t));
}
export function telefonBicim(t) {
  const c = telefonCekirdek(t);
  if (!c) return '';
  const d = `0${c}`;
  return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean).join(' ');
}
export function katGecerli(k) {
  const s = String(k ?? '').trim();
  return /^\d{1,2}$/.test(s) && Number(s) >= 1 && Number(s) <= 13;
}
// Perpa dışı adres parçaları: Hippos'taki ayırıcılar (· |) ve satır sonları temizlenir
export const adresParca = (s, n) => String(s || '').replace(/[·|*\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const adresYazi = (m) => (m.dis ? `${adresParca(m.tabela, 60)}, ${adresParca(m.acikAdres, 160)}` : `${m.blok}${m.kat} ${m.daire}`);
export function formHatalari(m) {
  const h = {};
  if (!(m.ad || '').trim()) h.ad = 'Adınızı yazın';
  if (m.dis) {
    if (adresParca(m.tabela, 60).length < 2) h.tabela = 'Tabela adını yazın';
    if (adresParca(m.acikAdres, 160).length < 8) h.acikAdres = 'Sokak ve kapı numarasıyla adresi yazın';
  } else {
    if (m.blok !== 'A' && m.blok !== 'B') h.blok = 'Blok seçin';
    if (!katGecerli(m.kat)) h.kat = 'Kat 1 ile 13 arası olmalı';
    if (!(m.daire || '').trim()) h.daire = 'Daire no yazın';
  }
  if (!telefonGecerli(m.telefon)) {
    const n = telefonCekirdek(m.telefon).length;
    h.telefon = n > 0 && n < 10 ? `Numarada ${10 - n} rakam eksik görünüyor (05xx xxx xx xx)` : 'Telefon 05xx xxx xx xx şeklinde olmalı';
  }
  return h;
}

// ---- Sunucuya gidecek sipariş ----
export const kalemGovdesi = (sepet) => sepet.map((k) => ({ ...(k.tip === 'sandvic'
      ? { tip: 'sandvic', key: k.key, ad: k.ad, boy: k.boy, ekmek: k.ekmek || null, secimler: k.secimler || [], ekstralar: k.ekstralar || [], adet: k.adet, birim: k.birim, not: k.not }
      : k.tip === 'tabak'
      ? { tip: 'tabak', ad: k.ad, malzemeler: k.malzemeler, adet: k.adet, birim: k.birim, not: k.not }
      : k.tip === 'byo'
      ? { tip: 'byo', ad: k.ad, boy: k.boy, ekmek: k.ekmek, malzemeler: k.malzemeler, adet: k.adet, birim: k.birim, not: k.not }
      : { tip: 'urun', key: k.key, ad: k.ad, porsiyon: k.porsiyon, ekler: (k.ekler || []).map(({ grup, id, ad, urunId, adet, porsiyon }) => ({ grup, id, ad, urunId, adet, ...(porsiyon ? { porsiyon } : {}) })), ...(k.salata ? { salata: true } : {}), adet: k.adet, birim: k.birim, not: k.not }), ...(k.kime?.length ? { kime: k.kime } : {}) }));
export function siparisGovdesi(sepet, musteri, odeme, not) {
  return {
    musteri: {
      ad: musteri.ad.trim(),
      telefon: telefonBicim(musteri.telefon),
      ...(musteri.dis
        ? { dis: true, tabela: adresParca(musteri.tabela, 60), adres: adresParca(musteri.acikAdres, 160) }
        : { blok: musteri.blok, kat: Number(musteri.kat), daire: String(musteri.daire).trim() }),
    },
    odeme,
    not: (not || '').trim(),
    toplam: sepetToplam(sepet),
    kalemler: kalemGovdesi(sepet),
  };
}

// ---- WhatsApp mesajı ----
export function kalemSatirlari(k) {
  const satirlar = [k.adetli ? `${k.adet} adet ${k.ad} — ${TL(k.birim * k.adet)}` : `${k.adet}× ${k.ad} — ${TL(k.birim * k.adet)}`];
  if (k.adetli) satirlar.push(`   ${TL(k.birim)} / adet`);
  if (k.tip === 'sandvic' && ((k.secimler || []).length || (k.ekstralar || []).length)) {
    satirlar.push(`   ${[...(k.secimler || []).map((x) => x.ad), ...(k.ekstralar || []).map((e) => `+${e.ad}${e.adet > 1 ? ` ×${e.adet}` : ''}`)].join(', ')}`);
  }
  if (k.salata) satirlar.push(`   ${salataOzet(k)}`);
  else if (k.tip === 'urun' && (k.ekler || []).length) {
    satirlar.push(`   ${k.ekler.map((e) => `${e.fiyat > 0 ? '+' : ''}${e.ad}${e.adet > 1 ? ` ×${e.adet}` : ''}`).join(', ')}`);
  }
  if (k.tip === 'byo' || k.tip === 'tabak') {
    const ic = [k.ekmek?.ad, ...k.malzemeler.map((m) => (m.adet > 1 ? `${m.ad} ×${m.adet}` : m.ad))].filter(Boolean).join(', ');
    satirlar.push(`   ${ic}`);
  }
  if (k.not) satirlar.push(`   Not: ${k.not}`);
  return satirlar;
}

// Bazı bilgisayarlarda WhatsApp satır sonlarını yutup her şeyi tek paragraf yapıyor, emojileri de � gösteriyor.
// Bu yüzden: emoji yok; ürünler • ile (▪ de emoji sayılıp bozuluyor), başlıklar *kalın* ile ayrılır — satırlar birleşse bile okunur.
const kalin = (s) => `*${String(s).replace(/\*/g, '').trim()}*`;
export function whatsappMesaji({ kod, sepet, musteri, odemeAd, not }) {
  const satirlar = (liste) => liste.flatMap((k) => {
    const [baslik, ...detay] = kalemSatirlari(k);
    return [`• ${kalin(baslik)}`, ...detay.map((d) => d.trim()), ''];
  });
  const gruplar = kimeGruplari(sepet); // boşsa gruplama sorulmamıştır
  const tek = gruplar.length === 1 && gruplar[0].ad === TEK_ETIKET;
  return [
    'Merhaba Perpa Sandviç, sitenizden sipariş verdim.',
    ...(kod ? [kalin(`Sipariş No: ${kod}`)] : []),
    '',
    ...(tek ? [kalin('Tek kişilik sipariş'), ''] : []),
    ...(gruplar.length && !tek ? gruplar.flatMap((g) => [`— ${kalin(g.ad)} —`, ...satirlar(g.kalemler)]) : satirlar(sepet)),
    `${kalin('Toplam:')} ${TL(sepetToplam(sepet))}`,
    `${kalin('Ödeme:')} ${odemeAd}`,
    `${kalin(musteri.dis ? 'Adres (Perpa dışı):' : 'Adres:')} ${adresYazi(musteri)}`,
    `${kalin('İsim:')} ${musteri.ad.trim()}`,
    `${kalin('Telefon:')} ${telefonBicim(musteri.telefon)}`,
    ...(not ? [`${kalin('Sipariş notu:')} ${not}`] : []),
    '',
    'Teşekkürler',
  ].join('\n');
}
// wa.me kısa linki yönlendirirken emojileri bozuyor (müşteri notundakiler dahil); doğrudan asıl adres kullanılır
export const whatsappLinki = (no, mesaj, bilgisayar = bilgisayarMi()) => `https://api.whatsapp.com/send?phone=${no}&text=${encodeURIComponent(bilgisayar ? bilgisayarMesaji(mesaj) : mesaj)}`;

// Bilgisayardaki WhatsApp satır sonlarını silebiliyor: bölümler | ile, ürün ayrıntıları → ile ayrılır (tek paragraf olsa da okunur).
// Satır sonu da \r\n gider; koruyan WhatsApp'larda her bölüm kendi satırında kalır. Telefondaki mesaj değişmez.
export function bilgisayarMesaji(mesaj) {
  let urunde = false; // "• ürün" satırından sonraki boş satıra kadar olanlar o ürünün ayrıntısı
  return mesaj.split(/\r?\n/).flatMap((satir) => {
    const s = satir.trim();
    if (!s) { urunde = false; return []; }
    if (s.startsWith('• ')) { urunde = true; return [`| ${s.slice(2)}`]; }
    return [`${urunde ? '→' : '|'} ${s}`];
  }).join('\r\n').replace(/^\| /, '');
}
export function bilgisayarMi(n = globalThis.navigator) {
  const ua = n?.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return false;
  if (/Macintosh/.test(ua) && n.maxTouchPoints > 1) return false; // iPad kendini Mac gibi tanıtır
  return /Windows NT|Macintosh|X11|CrOS/.test(ua);
}

// ---- Çalışma saati (her zaman İstanbul saatiyle; müşterinin telefon saati / saat dilimi önemli değil) ----
// "15:30", "15.30", "15,30", "1530", "15" gibi yazımları dakikaya çevirir; okunamazsa null
export function saatDk(s) {
  const t = String(s ?? '').trim();
  let m = t.match(/^(\d{1,2})\s*[:.,]\s*(\d{1,2})$/);
  if (!m) m = t.match(/^(\d{1,2})(\d{2})$/);
  if (!m) { const h = t.match(/^(\d{1,2})$/); if (h) m = [t, h[1], '0']; }
  if (!m) return null;
  const sa = Number(m[1]);
  const dk = Number(m[2]);
  if (sa > 24 || dk > 59 || (sa === 24 && dk > 0)) return null;
  return sa * 60 + dk;
}
export const saatYazi = (s) => { const d = saatDk(s); return d == null ? String(s || '') : `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; };
export function istanbulDk(simdi = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(simdi);
  const sa = Number(p.find((x) => x.type === 'hour')?.value);
  const dk = Number(p.find((x) => x.type === 'minute')?.value);
  return (sa % 24) * 60 + dk;
}
// Saat okunamazsa açık sayılır (yanlış yazılmış bir saat siparişi kilitlemesin)
export function acikMi(simdi, acilis, kapanis) {
  const a = saatDk(acilis);
  const k = saatDk(kapanis);
  if (a == null || k == null || a === k) return true;
  const dk = istanbulDk(simdi);
  return a < k ? dk >= a && dk < k : dk >= a || dk < k;
}
// Gün gün saatler (Hippos › Site ayarları): site.gunler = [Pazartesi … Pazar] → { acik, acilis, kapanis }.
// Liste yoksa her gün için tek açılış–kapanış kullanılır.
export const GUN_ADLARI = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const GUN_KISA = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
export function istanbulGun(simdi = new Date()) {
  const k = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Istanbul', weekday: 'short' }).format(simdi);
  return GUN_KISA[k] ?? 0;
}
export function gunSaati(site, acilis, kapanis, gun) {
  const g = Array.isArray(site?.gunler) ? site.gunler[gun] : null;
  if (!g) return { acik: true, acilis, kapanis };
  return { acik: g.acik !== false, acilis: g.acilis || acilis, kapanis: g.kapanis || kapanis };
}
// Bugünden sonraki ilk açık gün: "yarın" ya da gün adı (hiç açık gün yoksa null)
function sonrakiAcikGun(site, acilis, kapanis, bugunGun) {
  for (let i = 1; i <= 7; i++) {
    const gun = (bugunGun + i) % 7;
    const s = gunSaati(site, acilis, kapanis, gun);
    if (s.acik) return { ad: i === 1 ? 'yarın' : GUN_ADLARI[gun], saat: s };
  }
  return null;
}
// Saatin okunuşuna göre "-de" eki: 07:00'de, 09:00'da, 08:30'da, 08:15'te
export function saatEki(yazi) {
  const [s, d] = String(yazi).split(':').map(Number);
  if (d) return ({ 5: 'te', 15: 'te', 20: 'de', 25: 'te', 35: 'te', 45: 'te', 50: 'de', 55: 'te' })[d] || 'da';
  return ({ 3: 'te', 4: 'te', 5: 'te', 13: 'te', 14: 'te', 15: 'te', 0: 'da', 6: 'da', 9: 'da', 10: 'da', 16: 'da', 19: 'da' })[s] || 'de';
}
// Sipariş alınıyor mu? Elle kapatma (Hippos › Site ayarları) + o günün açılış/kapanış saati.
// { acik, sebep: 'elle' | 'gun' | 'once' | 'sonra' | null, mesaj, saat: { acilis, kapanis } | null, acilacak: { gun, saat } | null }
// acilacak: ana sayfadaki tek satırlık "Şu an kapalıyız" şeridi için; elle yazılmış mesaj varsa null (o mesaj aynen görünür)
export function siparisDurumu(site, acilis, kapanis, simdi = new Date()) {
  const ozel = String(site?.kapaliMesaj || '').trim();
  const gun = istanbulGun(simdi);
  const bugun = gunSaati(site, acilis, kapanis, gun);
  const saat = bugun.acik ? { acilis: saatYazi(bugun.acilis), kapanis: saatYazi(bugun.kapanis) } : null;
  if (site && site.siparisAcik === false) return { acik: false, sebep: 'elle', mesaj: ozel || 'Şu an sipariş alamıyoruz, anlayışınız için teşekkür ederiz 🙏', saat };
  const sonraki = sonrakiAcikGun(site, acilis, kapanis, gun);
  const bekleriz = sonraki ? `${sonraki.ad === 'yarın' ? 'Yarın' : sonraki.ad} ${saatYazi(sonraki.saat.acilis)}'de bekleriz 🙏` : 'Bekleriz 🙏';
  const acilacak = sonraki ? { gun: sonraki.ad === 'yarın' ? 'Yarın' : sonraki.ad, saat: saatYazi(sonraki.saat.acilis) } : null;
  if (!bugun.acik) return { acik: false, sebep: 'gun', mesaj: `Bugün sipariş almıyoruz. ${bekleriz}`, saat, acilacak };
  if (acikMi(simdi, bugun.acilis, bugun.kapanis)) return { acik: true, sebep: null, mesaj: '', saat };
  const a = saatDk(bugun.acilis);
  const once = a != null && istanbulDk(simdi) < a && a < (saatDk(bugun.kapanis) ?? 1440);
  if (once) return { acik: false, sebep: 'once', mesaj: `Bugün sipariş saatlerimiz ${saat.acilis}–${saat.kapanis}. Birazdan bekleriz 🙏`, saat, acilacak: { gun: 'Bugün', saat: saat.acilis } };
  return { acik: false, sebep: 'sonra', mesaj: ozel || `Bugünlük siparişlerimiz kapandı. ${bekleriz}`, saat, acilacak: ozel ? null : acilacak };
}

// ---- Tükendi (Hippos'ta işaretlenir, sadece o gün geçerli) ve sıcak yemeklerin günü ----
export const bugun = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
// Süreli tükendi (ekmekler): tukendiBitis (ms) geçince kendiliğinden müsait olur
export const tukendiMi = (u) => !!u && u.tukendi === bugun() && !(u.tukendiBitis && Date.now() >= u.tukendiBitis);
export const tukendiKalan = (u) => (tukendiMi(u) && u.tukendiBitis ? Math.max(0, u.tukendiBitis - Date.now()) : null);
export const kalanYazi = (ms) => { const s = Math.ceil((ms || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// Ekmek seçilemez mi? Süresiz tükendi: evet. Süreli (fırında): seçilebilir, sipariş ekmek çıkınca gönderilir
export const ekmekEngelli = (k) => (tukendiMi(k) && tukendiKalan(k) == null) || ekmekStok(k) === 0;
// Ekmeğin hızlı stoku (Hippos'ta "N kaldı"); yoksa ya da ekmek fırındaysa null
export const ekmekStok = (k) => (!k || tukendiKalan(k) != null ? null : stokKalan(k, 'tam'));
// Bu ekmekten sepete kaç sandviç daha eklenebilir (aynı ekmeği kullanan bütün sandviçler birlikte sayılır; sayı yoksa Infinity)
export const ekmekKullanimi = (sepet, menu, kart) => (sepet || []).reduce((t, k) => t + (kalemEkmekKarti(menu, k)?.kod === kart?.kod ? Math.max(1, Number(k.adet) || 1) : 0), 0);
export function ekmekEklenebilir(sepet, menu, kart) {
  const n = ekmekStok(kart);
  return n == null ? Infinity : Math.max(0, n - ekmekKullanimi(sepet, menu, kart));
}
// Sepette fırından çıkmasını bekleyen ekmekler: [{ kisa, kalan }]
export function sepetBekleyenEkmekler(sepet, menu) {
  const m = new Map();
  (sepet || []).forEach((k) => {
    const e = kalemEkmekKarti(menu, k);
    const kalan = e ? tukendiKalan(e) : null;
    if (kalan != null) m.set(e.kod, { kisa: e.kisa, kalan });
  });
  return [...m.values()];
}
// Sepet kaleminin ekmek kartı (online sandviç: kod; kendi sandviçin: ekmek + boy)
export function kalemEkmekKarti(menu, k) {
  if (!k?.ekmek) return null;
  const kartlar = ekmekKartlari(menu);
  if (k.ekmek.kod) return kartlar.find((x) => x.kod === k.ekmek.kod) || null;
  return kartlar.find((x) => x.ekmekKey === k.ekmek.key && x.boy === k.boy) || null;
}
// Sandviçin yapılabileceği ekmeklerin hepsi tükendiyse sandviç de tükendi sayılır
export const ekmekYokMu = (menu, u) => { const k = ekmekKartlari(menu, u); return k.length > 0 && k.every(ekmekEngelli); };
// Mutfak bugünün menüsünü gönderdi mi? Göndermediyse sıcak yemekler gösterilmez (dünün yemekleri satılmasın)
export const sicakHazirMi = (menu) => !!menu && menu.mutfakTarihi === bugun();
// Cumartesi ve pazar sıcak yemek çıkmaz ("saat 10:00 gibi hazır" yazıp müşteriyi bekletmesin).
// Mutfak yine de o gün menü gönderirse sicakHazirMi doğru olur, yemekler normal açılır.
export const sicakYokGunu = (menu, simdi = new Date()) => istanbulGun(simdi) >= 5 && !sicakHazirMi(menu);
// ---- Hızlı stok (Hippos'ta tükendi rozetinden 2–7 adet verilir) ----
// u.stok = { tam|az|kucuk|buyuk: kalan adet } · u.tamTukendi: tam porsiyon tükendi (az porsiyon satılabilir)
export function stokKalan(u, porsiyon = 'tam') {
  const v = u?.stok?.[porsiyon || 'tam'];
  return Number.isFinite(v) ? v : null;
}
// Fotoğraftaki sarı hap: Hippos'ta hızlı stok verilmişse "Son 3 adet" / "Son 3 porsiyon", yoksa null.
// Birden çok porsiyonu olanlarda (az/tam, boylar) sayılar ayrı olduğundan porsiyon düğmesinde yazar, hap çıkmaz.
export function kalanRozeti(u) {
  if (!u || u.tip === 'sandvic' || u.azFiyat || u.porsiyonlar?.length || porsiyonYok(u, 'tam')) return null;
  const n = stokKalan(u, 'tam');
  return n > 0 ? `Son ${n} ${u.tip === 'yemek' && !u.adet ? 'porsiyon' : 'adet'}` : null;
}
export const porsiyonAnahtarlari = (u) => (u?.porsiyonlar?.length ? u.porsiyonlar.map((x) => x.key) : u?.azFiyat ? ['az', 'tam'] : ['tam']);
// Bu porsiyon şu an verilemez mi? (ürün tükendi, tam porsiyon tükendi ya da stok 0)
export function porsiyonYok(u, porsiyon = 'tam') {
  if (!u || tukendiMi(u)) return true;
  const p = porsiyon || 'tam';
  if (p === 'tam' && u.tamTukendi === bugun()) return true;
  return stokKalan(u, p) === 0;
}
// Sepette bu ürün+porsiyondan kaç adet var (seçenekli satırlar dahil)
export const sepetteKac = (sepet, key, porsiyon = 'tam') => (sepet || []).filter((k) => k.tip === 'urun' && k.key === key && (k.porsiyon || 'tam') === (porsiyon || 'tam')).reduce((t, k) => t + k.adet, 0);
// Stoklu bir şeyin sepette toplam kaç adet kullanıldığı: menü ürünü (anahtar + porsiyon; tek başına ya da salataya eklenmiş)
// ya da kahvaltı malzemesi (yumurta: kahvaltı tabağında ya da salatada)
export function stokKullanimi(sepet, { menuKey, porsiyon = 'tam', tabakKey } = {}) {
  let t = 0;
  (sepet || []).forEach((k) => {
    const ka = Math.max(1, Number(k.adet) || 1);
    if (menuKey && k.tip === 'urun' && !k.salata && k.key === menuKey && (k.porsiyon || 'tam') === (porsiyon || 'tam')) t += ka;
    if (tabakKey && k.tip === 'tabak') (k.malzemeler || []).forEach((m) => { if (m.key === tabakKey) t += ka * Math.max(1, Number(m.adet) || 1); });
    if (k.salata) (k.ekler || []).forEach((e) => {
      if ((menuKey && e.menuKey === menuKey && (e.porsiyon || 'tam') === (porsiyon || 'tam')) || (tabakKey && e.tabakKey === tabakKey)) t += ka * Math.max(1, Number(e.adet) || 1);
    });
  });
  return t;
}
// Sepete en fazla kaç adet daha eklenebilir (stok yoksa sınırsız: Infinity)
export function eklenebilir(sepet, u, porsiyon = 'tam') {
  if (porsiyonYok(u, porsiyon)) return 0;
  const kalan = stokKalan(u, porsiyon);
  return kalan == null ? Infinity : Math.max(0, kalan - stokKullanimi(sepet, { menuKey: u.key, porsiyon }));
}
export function musaitMi(menu, u) {
  if (!u) return false;
  if (tukendiMi(u)) return false;
  if (porsiyonAnahtarlari(u).every((p) => porsiyonYok(u, p))) return false;
  if (u.kat === 'sicak' && !sicakHazirMi(menu)) return false;
  return true;
}
// Sepette artık verilemeyecek satırlar: [{ uid, ad, neden }]
export function sepetSorunlari(sepet, menu) {
  if (!menu) return [];
  const harita = new Map(menu.urunler.map((u) => [u.key, u]));
  const tabakMal = new Map((menu.tabak?.malzemeler || []).map((m) => [m.key, m]));
  // Salatadaki ek: menüden gelen yemek, kahvaltıdaki yumurta ya da sandviçteki beyaz peynir tükendiyse
  const salataEkBitti = (e) => (e.menuKey && porsiyonYok(harita.get(e.menuKey), e.porsiyon || 'tam'))
    || (e.tabakKey && tukendiMi(tabakMal.get(e.tabakKey)))
    || (e.byoKey && tukendiMi(menu.byo?.malzemeler?.find((x) => x.key === e.byoKey)));
  // Salatadaki ekin hızlı stoku (Hippos'ta "N adet kaldı") ve sepetin tamamında bunu aşıp aşmadığı
  const salataEkStok = (e) => (e.menuKey ? stokKalan(harita.get(e.menuKey), e.porsiyon || 'tam') : e.tabakKey ? stokKalan(tabakMal.get(e.tabakKey), 'tam') : null);
  const salataEkFazla = (e) => { const s = salataEkStok(e); return s != null && stokKullanimi(sepet, { menuKey: e.menuKey, porsiyon: e.porsiyon || 'tam', tabakKey: e.tabakKey }) > s; };
  // Sandviçe eklenen ekstra malzeme sonradan tükendiyse
  const ekstraBitti = (e) => tukendiMi(menu.byo?.malzemeler?.find((x) => x.key === e.key));
  // Ekmeğin kalan sayısından fazla sandviç
  const ekmekFazla = (k) => { const e = kalemEkmekKarti(menu, k); const n = e ? ekmekStok(e) : null; return n != null && ekmekKullanimi(sepet, menu, e) > n ? `${e.kisa} ekmekten en fazla ${n} adet kaldı` : null; };
  const sorunlar = [];
  sepet.forEach((k) => {
    if (menuKalemiMi(k)) {
      const u = harita.get(k.key);
      if (!u) sorunlar.push({ uid: k.uid, ad: k.ad, neden: 'menüde yok' });
      else if (tukendiMi(u)) sorunlar.push({ uid: k.uid, ad: k.ad, neden: 'tükendi' });
      else if (k.tip === 'urun' && porsiyonYok(u, k.porsiyon)) sorunlar.push({ uid: k.uid, ad: k.ad, neden: 'tükendi' });
      else if (k.salata && (k.ekler || []).some((e) => salataEkBitti(e))) {
        const adlar = k.ekler.filter((e) => salataEkBitti(e)).map((e) => e.ad);
        sorunlar.push({ uid: k.uid, ad: k.ad, neden: `${adlar.join(', ')} tükendi` });
      }
      else if (k.salata && (k.ekler || []).some((e) => salataEkFazla(e))) {
        const e = k.ekler.find((x) => salataEkFazla(x));
        sorunlar.push({ uid: k.uid, ad: k.ad, neden: `${e.ad}: en fazla ${salataEkStok(e)} adet kaldı` });
      }
      else if (k.tip === 'urun' && !k.salata && stokKalan(u, k.porsiyon) != null && stokKullanimi(sepet, { menuKey: k.key, porsiyon: k.porsiyon }) > stokKalan(u, k.porsiyon)) {
        sorunlar.push({ uid: k.uid, ad: k.ad, neden: `en fazla ${stokKalan(u, k.porsiyon)} adet kaldı` });
      }
      else if (k.tip === 'sandvic' && ekmekEngelli(kalemEkmekKarti(menu, k))) sorunlar.push({ uid: k.uid, ad: k.ad, neden: 'ekmeği tükendi' });
      else if (k.tip === 'sandvic' && ekmekFazla(k)) sorunlar.push({ uid: k.uid, ad: k.ad, neden: ekmekFazla(k) });
      else if (k.tip === 'sandvic' && (k.ekstralar || []).some(ekstraBitti)) sorunlar.push({ uid: k.uid, ad: k.ad, neden: `ekstra ${k.ekstralar.filter(ekstraBitti).map((e) => e.ad).join(', ')} tükendi` });
      else if (u.kat === 'sicak' && !sicakHazirMi(menu)) sorunlar.push({ uid: k.uid, ad: k.ad, neden: sicakYokGunu(menu) ? 'hafta sonu sıcak yemek çıkmıyor' : 'bugünün yemekleri henüz hazır değil' });
    } else if (k.tip === 'byo' && ekmekEngelli(kalemEkmekKarti(menu, k))) {
      sorunlar.push({ uid: k.uid, ad: k.ad, neden: 'ekmeği tükendi' });
    } else if (k.tip === 'byo' && ekmekFazla(k)) {
      sorunlar.push({ uid: k.uid, ad: k.ad, neden: ekmekFazla(k) });
    } else if (k.tip === 'byo' && (k.malzemeler || []).some((m) => tukendiMi(menu.byo?.malzemeler?.find((x) => x.key === m.key)))) {
      const adlar = k.malzemeler.filter((m) => tukendiMi(menu.byo?.malzemeler?.find((x) => x.key === m.key))).map((m) => m.ad);
      sorunlar.push({ uid: k.uid, ad: k.ad, neden: `${adlar.join(', ')} tükendi` });
    } else if (k.tip === 'byo' && !(k.malzemeler || []).length) {
      // İçi boş sandviç (yalnız ekmek) gönderilmez: eski sepetler ve "Tekrarla" için (31 Aralık, #288)
      sorunlar.push({ uid: k.uid, ad: k.ad, neden: 'içine malzeme seçilmedi', bos: true });
    } else if (k.tip === 'tabak') {
      const biten = (k.malzemeler || []).filter((m) => tukendiMi(tabakMal.get(m.key))).map((m) => m.ad);
      if (biten.length) sorunlar.push({ uid: k.uid, ad: k.ad, neden: `tükendi: ${biten.join(', ')}` });
    }
  });
  return sorunlar;
}
