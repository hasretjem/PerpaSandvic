import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../src/mantik.js';
const menu = JSON.parse(fs.readFileSync(new URL('./ornek-menu.json', import.meta.url)));
const u = (k) => menu.urunler.find((x) => x.key === k);
let s = [];
s = M.sepeteEkle(s, u('p:10'), 'az');
s = M.sepeteEkle(s, u('p:10'), 'az');
s = M.sepeteEkle(s, u('p:10'), 'tam');
assert.equal(s.length, 2);
assert.equal(M.sepettekiAdet(s, 'p:10', 'az'), 2);
assert.equal(M.sepetToplam(s), 170);
s = M.sepeteEkle(s, u('p:30'), 'tam', 1, 'şekersiz');
s = M.sepeteEkle(s, u('p:30'), 'tam');
assert.equal(s.filter((k) => k.key === 'p:30').length, 2, 'notlu ayrı satır');
s = M.menudenAzalt(s, 'p:30');
assert.equal(s.find((k) => k.key === 'p:30').not, 'şekersiz', 'notsuz satır önce azalır');
const k = M.byoKalemi(menu.byo, 'buyuk', 'e:1', { 'm:1': 2, 'm:3': 1 }, ' acısız ');
assert.equal(k.birim, 30 + 80 + 10);
assert.equal(k.not, 'acısız');
s = [...s, k];
const taze = M.sepetiTazele(s, { ...menu, urunler: menu.urunler.filter((x) => x.key !== 'p:30') });
assert.ok(!taze.some((x) => x.key === 'p:30'), 'menüden kalkan ürün düşer');
assert.ok(M.katGecerli('13') && M.katGecerli(1) && !M.katGecerli('14') && !M.katGecerli('0') && !M.katGecerli('3a'));
assert.ok(M.telefonGecerli('0551 008 62 48') && M.telefonGecerli('+90 551 008 62 48') && !M.telefonGecerli('0212 555 44 33'));
assert.equal(M.telefonBicim('+905510086248'), '0551 008 62 48');
const h = M.formHatalari({ ad: '', blok: 'C', kat: '20', daire: '', telefon: '12' });
assert.deepEqual(Object.keys(h).sort(), ['ad', 'blok', 'daire', 'kat', 'telefon']);
const mus = { ad: 'Ali', blok: 'A', kat: '5', daire: '12', telefon: '05510086248' };
assert.deepEqual(M.formHatalari(mus), {});
const g = M.siparisGovdesi(s, mus, 'nakit', '');
assert.equal(g.musteri.kat, 5);
assert.equal(g.toplam, M.sepetToplam(s));
const w = M.whatsappMesaji({ kod: 7, sepet: s, musteri: mus, odemeAd: 'Nakit', not: '' });
assert.ok(w.startsWith('Merhaba Perpa Sandviç, ') && w.includes('*Sipariş No: 7*') && w.includes('*Adres:* A5 ') && w.endsWith('Teşekkürler'));
assert.ok(!/\p{Extended_Pictographic}/u.test(w), 'mesajda emoji yok');
assert.equal(new URL(M.whatsappLinki('905510086248', w)).searchParams.get('text'), w, 'link mesajı aynen taşır');
{
  const bm = M.bilgisayarMesaji(w);
  const tek = bm.replace(/\s+/g, ' '); // WhatsApp satırları birleştirirse
  assert.ok(tek.includes('verdim. | *Sipariş No: 7* | *') && tek.includes('→ Not: acısız | ') && tek.includes(' | *Ödeme:* Nakit | *Adres:* A5 ') && tek.endsWith(' | Teşekkürler'), tek);
  assert.ok(!tek.includes('•') && !/\p{Extended_Pictographic}/u.test(tek));
  assert.equal(new URL(M.whatsappLinki('905510086248', w, true)).searchParams.get('text'), bm);
  const mi = (userAgent, maxTouchPoints = 0) => M.bilgisayarMi({ userAgent, maxTouchPoints });
  assert.ok(mi('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140') && mi('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari'));
  assert.ok(!mi('Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile') && !mi('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)') && !mi('Mozilla/5.0 (Macintosh)', 5) && !M.bilgisayarMi(undefined));
  console.log(tek);
}
assert.ok(w.includes('Francala, Kaşar ×2, Domates') && w.includes('Not: acısız'));
assert.ok(M.acikMi(new Date(Date.UTC(2026, 0, 1, 6)), '08:00', '17:00') && !M.acikMi(new Date(Date.UTC(2026, 0, 1, 14, 5)), '08:00', '17:00'));
// Çalışma saati: İstanbul saatiyle (UTC+3), noktalı yazım, elle kapatma
{
  const ist = (sa, dk = 0) => new Date(Date.UTC(2026, 11, 17, sa - 3, dk));
  assert.equal(M.saatDk('15.30'), 930); assert.equal(M.saatDk('15:30'), 930); assert.equal(M.saatDk('1530'), 930); assert.equal(M.saatDk('8'), 480); assert.equal(M.saatDk('25:00'), null); assert.equal(M.saatDk(''), null);
  assert.equal(M.istanbulDk(ist(11, 40)), 700);
  assert.ok(M.acikMi(ist(11, 40), '08:00', '15.30'));
  assert.ok(M.acikMi(ist(15, 29), '08:00', '15.30'));
  assert.ok(!M.acikMi(ist(15, 30), '08:00', '15.30'));
  assert.ok(!M.acikMi(ist(7, 59), '08:00', '15:30'));
  assert.ok(M.acikMi(ist(3), 'saçma', '15:30'), 'okunamayan saat siparişi kilitlemez');
  const site = { siparisAcik: true, kapaliMesaj: '15.30 dan sonra servisimiz yok' };
  assert.deepEqual(M.siparisDurumu(site, '08:00', '15.30', ist(11, 40)), { acik: true, sebep: null, mesaj: '', saat: { acilis: '08:00', kapanis: '15:30' } });
  const sonra = M.siparisDurumu(site, '08:00', '15.30', ist(16));
  assert.equal(sonra.acik, false); assert.equal(sonra.sebep, 'sonra'); assert.equal(sonra.mesaj, '15.30 dan sonra servisimiz yok');
  const once = M.siparisDurumu(site, '08:00', '15.30', ist(7));
  assert.equal(once.sebep, 'once'); assert.ok(once.mesaj.includes('08:00–15:30'));
  const elle = M.siparisDurumu({ ...site, siparisAcik: false }, '08:00', '15.30', ist(11));
  assert.equal(elle.acik, false); assert.equal(elle.sebep, 'elle');
  assert.ok(M.siparisDurumu({ siparisAcik: true, kapaliMesaj: '' }, '08:00', '15:30', ist(18)).mesaj.includes('kapandı'));
  // Gün gün saatler: 17 Aralık 2026 Perşembe (3)
  assert.equal(M.istanbulGun(ist(11)), 3);
  assert.equal(M.istanbulGun(new Date(Date.UTC(2026, 11, 20, 22, 30))), 0, 'Pazar 22:30 UTC = İstanbul Pazartesi 01:30');
  const g = (acik, a, k) => ({ acik, acilis: a, kapanis: k });
  const hafta = [g(true, '08:00', '15:30'), g(true, '08:00', '15:30'), g(true, '08:00', '15:30'), g(true, '09:00', '14:00'), g(true, '08:00', '15:30'), g(false, '08:00', '13:00'), g(false, '08:00', '13:00')];
  const s2 = { siparisAcik: true, kapaliMesaj: '', gunler: hafta };
  assert.ok(!M.siparisDurumu(s2, '08:00', '15:30', ist(8, 30)).acik, 'Perşembe 09:00 açılır');
  const per = M.siparisDurumu(s2, '08:00', '15:30', ist(10));
  assert.ok(per.acik); assert.deepEqual(per.saat, { acilis: '09:00', kapanis: '14:00' });
  assert.equal(M.siparisDurumu(s2, '08:00', '15:30', ist(14, 30)).sebep, 'sonra');
  const cuma = new Date(Date.UTC(2026, 11, 18, 14)); // Cuma 17:00
  assert.ok(M.siparisDurumu(s2, '08:00', '15:30', cuma).mesaj.includes("Pazartesi 08:00'de"), 'hafta sonu kapalıysa Pazartesi denir');
  const cmt = M.siparisDurumu(s2, '08:00', '15:30', new Date(Date.UTC(2026, 11, 19, 8)));
  assert.equal(cmt.acik, false); assert.equal(cmt.sebep, 'gun'); assert.equal(cmt.saat, null);
  assert.ok(M.siparisDurumu({ ...s2, kapaliMesaj: 'Paketçimiz yok 🙏' }, '08:00', '15:30', ist(15)).mesaj === 'Paketçimiz yok 🙏');
  assert.ok(M.siparisDurumu({ siparisAcik: true, gunler: [] }, '08:00', '15:30', ist(11)).acik, 'boş liste: tek saat kullanılır');
}
console.log('Tüm mantık testleri geçti ✓');
const tb = { malzemeler: [{ key: 't:1', ad: 'Domates', fiyat: 15 }, { key: 't:2', ad: 'Beyaz peynir', fiyat: 40 }] };
const tk = M.tabakKalemi(tb, { 't:1': 2, 't:2': 1 }, 'az tuz');
assert.equal(tk.birim, 70);
assert.ok(M.kalemSatirlari({ ...tk, adet: 1 }).join('\n').includes('Domates ×2, Beyaz peynir'));
assert.equal(M.siparisGovdesi([tk], { ad: 'a', blok: 'A', kat: '1', daire: '1', telefon: '05345912406' }, 'nakit', '').kalemler[0].tip, 'tabak');
assert.ok(M.telefonGecerli('+90 534 591 24 06') && M.telefonGecerli('00905345912406') && !M.telefonGecerli('+900534591240'));
console.log('Tabak ve telefon testleri geçti ✓');

// ---- Salata: küçük/büyük boy + seçenek şablonu ----
{
  const m = await import('../src/mantik.js');
  const assert = (await import('node:assert/strict')).default;
  const sal = { key: 'p:1074', ad: 'Sade Salata', fiyat: 115, tip: 'yemek', porsiyonlar: [{ key: 'kucuk', ad: 'Küçük boy', fiyat: 115 }, { key: 'buyuk', ad: 'Büyük boy', fiyat: 150 }],
    secenekler: [{ id: 's1', ad: 'Ekstra', min: 0, max: 2, tekrar: true, secenekler: [{ id: 'o1', ad: 'Tavuk', fiyat: 120, urunId: 1084 }, { id: 'o2', ad: 'Sossuz', fiyat: 0, urunId: null }] },
      { id: 's2', ad: 'Sos', min: 1, max: 1, tekrar: false, secenekler: [{ id: 'a', ad: 'Nar ekşili', fiyat: 0 }] }] };
  assert.equal(m.urunBirim(sal, 'buyuk'), 150);
  assert.deepEqual(Object.keys(m.secimHatalari(sal, {})), ['s2']);
  assert.deepEqual(m.secimHatalari(sal, { s1: { o1: 3 }, s2: { a: 1 } }), { s1: 'En çok 2 seçebilirsiniz' });
  const k = m.urunKalemi(sal, 'kucuk', { s1: { o1: 2, o2: 1 }, s2: { a: 1 } }, 1, '');
  assert.equal(k.birim, 115 + 240);
  assert.equal(k.ad, 'Sade Salata (Küçük boy)');
  const g = m.siparisGovdesi([k], { ad: 'A', telefon: '05345912406', blok: 'A', kat: 3, daire: '5' }, 'nakit', '');
  assert.equal(g.kalemler[0].ekler.length, 3);
  assert.equal(g.kalemler[0].ekler[0].urunId, 1084);
  const yeni = { ...sal, porsiyonlar: [{ key: 'kucuk', ad: 'Küçük boy', fiyat: 125 }, { key: 'buyuk', ad: 'Büyük boy', fiyat: 160 }], secenekler: [{ ...sal.secenekler[0], secenekler: [{ id: 'o1', ad: 'Tavuk', fiyat: 130, urunId: 1084 }] }, sal.secenekler[1]] };
  const t = m.sepetiTazele([k], { urunler: [yeni] });
  assert.equal(t[0].birim, 125 + 260);
  assert.equal(m.sepeteEkle([], sal, 'buyuk')[0].birim, 150);
  console.log('Salata ve seçenek testleri geçti ✓');
}

// ---- Tükendi ve sıcak yemek günü ----
{
  const m = await import('../src/mantik.js');
  const assert = (await import('node:assert/strict')).default;
  const b = m.bugun();
  const menu = { mutfakTarihi: '2000-01-01', urunler: [
    { key: 'p:1', ad: 'Nohut', kat: 'sicak', fiyat: 130 },
    { key: 'p:2', ad: 'Ayran', kat: 'icecek', fiyat: 30, tukendi: b },
    { key: 'p:3', ad: 'Tost', kat: 'sandvic', fiyat: 90, tukendi: '2000-01-01' },
  ], tabak: { malzemeler: [{ key: 't:9', ad: 'Bal', fiyat: 40, tukendi: b }] } };
  assert.equal(m.musaitMi(menu, menu.urunler[0]), false);
  assert.equal(m.musaitMi({ ...menu, mutfakTarihi: b }, menu.urunler[0]), true);
  assert.equal(m.musaitMi(menu, menu.urunler[1]), false);
  assert.equal(m.musaitMi(menu, menu.urunler[2]), true); // dünkü tükendi sabah açılır
  const sepet = [
    { uid: 'a', tip: 'urun', key: 'p:2', ad: 'Ayran', porsiyon: 'tam', adet: 1, birim: 30 },
    { uid: 'b', tip: 'urun', key: 'p:3', ad: 'Tost', porsiyon: 'tam', adet: 1, birim: 90 },
    { uid: 'c', tip: 'tabak', ad: 'Tabak', malzemeler: [{ key: 't:9', ad: 'Bal', adet: 1 }], adet: 1, birim: 40 },
  ];
  const s = m.sepetSorunlari(sepet, menu);
  assert.deepEqual(s.map((x) => x.uid), ['a', 'c']);
  console.log('Tükendi testleri geçti ✓');
}

// ---- İçi boş sandviç gönderilmez ----
{
  const m = await import('../src/mantik.js');
  const byo = { ekmekler: [], malzemeler: [{ key: 'krem', ad: 'Krem Peynir', fiyat: { normal: 25 } }] };
  const k = (uid, malzemeler) => ({ uid, tip: 'byo', ad: 'Kendi sandviçin (Küçük)', boy: 'normal', ekmek: { key: 'e', ad: 'Beyaz' }, malzemeler, adet: 1, birim: 50 });
  const s = m.sepetSorunlari([k('bos', []), k('dolu', [{ key: 'krem', ad: 'Krem Peynir', adet: 1 }])], { urunler: [], byo });
  assert.deepEqual(s.map((x) => [x.uid, x.bos]), [['bos', true]]);
  console.log('Boş sandviç testi geçti ✓');
}

// ---- Ekmek tükendi (süreli) ----
{
  const m = await import('../src/mantik.js');
  const assert = (await import('node:assert/strict')).default;
  const b = m.bugun();
  const kart = (kod, boy, key, ek = {}) => ({ kod, boy, ekmekKey: key, ad: kod, kisa: kod, ...ek });
  const menu = {
    urunler: [{ key: 'ol:1', ad: 'Sosis', tip: 'sandvic', kat: 'sandvic', boylar: { normal: { fiyat: 100 }, buyuk: { fiyat: 130 } } }],
    byo: { ekmekler: [{ key: 'm:b', fiyat: { normal: 50, buyuk: 55 } }], malzemeler: [] },
    ekmekKartlari: [
      kart('buyuk-beyaz', 'buyuk', 'm:b', { tukendi: b }),
      kart('normal-beyaz', 'normal', 'm:b', { tukendi: b, tukendiBitis: Date.now() + 5 * 60000 }),
      kart('buyuk-kepek', 'buyuk', 'm:k', { tukendi: b, tukendiBitis: Date.now() - 1000 }),
    ],
  };
  const [bb, nb, bk] = menu.ekmekKartlari;
  assert.equal(m.tukendiMi(bb), true);
  assert.equal(m.tukendiMi(nb), true);
  assert.ok(m.tukendiKalan(nb) > 290000 && m.tukendiKalan(nb) <= 300000);
  assert.equal(m.tukendiMi(bk), false); // süresi doldu, açıldı
  assert.equal(m.kalanYazi(9 * 60000 + 32000), '9:32');
  assert.equal(m.ekmekYokMu(menu, menu.urunler[0]), false);
  assert.equal(m.ekmekYokMu({ ...menu, ekmekKartlari: [bb, nb] }, menu.urunler[0]), false); // fırındaki seçilebilir
  assert.equal(m.ekmekYokMu({ ...menu, ekmekKartlari: [bb] }, menu.urunler[0]), true);
  assert.equal(m.ekmekEngelli(nb), false);
  const sepet = [
    { uid: 'a', tip: 'sandvic', key: 'ol:1', ad: 'Sosis', boy: 'buyuk', ekmek: { key: 'm:b', kod: 'buyuk-beyaz' }, adet: 1, birim: 130 },
    { uid: 'b', tip: 'sandvic', key: 'ol:1', ad: 'Sosis', boy: 'buyuk', ekmek: { key: 'm:k', kod: 'buyuk-kepek' }, adet: 1, birim: 130 },
    { uid: 'c', tip: 'byo', ad: 'Kendi', boy: 'normal', ekmek: { key: 'm:b' }, malzemeler: [{ key: 'b:9', ad: 'Kaşar', adet: 1 }], adet: 1, birim: 50 },
  ];
  assert.deepEqual(m.sepetSorunlari(sepet, menu).map((x) => x.uid), ['a']); // c: fırında, sipariş alınır
  assert.deepEqual(m.sepetBekleyenEkmekler(sepet, menu).map((x) => x.kisa), ['normal-beyaz']);
  console.log('Ekmek tükendi testleri geçti ✓');
}

// ---- Kendi sandviçin malzeme tükendi ----
{
  const m = await import('../src/mantik.js');
  const assert = (await import('node:assert/strict')).default;
  const menu = { urunler: [], byo: { ekmekler: [{ key: 'm:b', fiyat: { normal: 50 } }], malzemeler: [{ key: 'b:1', ad: 'Kaşar', fiyat: { normal: 20 }, tukendi: m.bugun() }, { key: 'b:2', ad: 'Domates', fiyat: { normal: 10 } }] }, ekmekKartlari: [] };
  const sepet = [{ uid: 'x', tip: 'byo', ad: 'Kendi', boy: 'normal', ekmek: { key: 'm:b' }, malzemeler: [{ key: 'b:1', ad: 'Kaşar', adet: 1 }, { key: 'b:2', ad: 'Domates', adet: 1 }], adet: 1, birim: 80 }];
  const s = m.sepetSorunlari(sepet, menu);
  assert.equal(s.length, 1); assert.match(s[0].neden, /Kaşar tükendi/);
  console.log('Malzeme tükendi testleri geçti ✓');
}

// ---- Hızlı stok ----
{
  const bug = M.bugun();
  const y = { key: 'p:99', ad: 'Fasulye', fiyat: 200, azFiyat: 150, stok: { tam: 2, az: 1 } };
  let t = [];
  assert.equal(M.eklenebilir(t, y, 'tam'), 2);
  t = M.sepeteEkle(t, y, 'tam', 2);
  assert.equal(M.eklenebilir(t, y, 'tam'), 0, 'stok kadar eklendi');
  assert.equal(M.eklenebilir(t, y, 'az'), 1);
  assert.equal(M.sepetSorunlari(t, { urunler: [y] }).length, 0);
  assert.equal(M.sepetSorunlari(t, { urunler: [{ ...y, stok: { tam: 1 } }] })[0].neden, 'en fazla 1 adet kaldı');
  const tamBitti = { ...y, stok: undefined, tamTukendi: bug };
  assert.ok(M.porsiyonYok(tamBitti, 'tam') && !M.porsiyonYok(tamBitti, 'az'), 'tam bitti, az var');
  assert.ok(M.musaitMi({ urunler: [] }, tamBitti), 'az porsiyon hâlâ satılır');
  assert.ok(!M.musaitMi({ urunler: [] }, { ...tamBitti, stok: { az: 0 } }), 'ikisi de bitti');
  assert.equal(M.eklenebilir([], { key: 'p:1', fiyat: 5 }, 'tam'), Infinity, 'stoksuz ürün sınırsız');
}
console.log('hızlı stok testleri tamam');

// Adet satılan ürün: sepette ve WhatsApp mesajında "N adet" ve birim fiyat yazar
{
  const kofte = { key: 'p:900', ad: 'Ev Köftesi', tip: 'yemek', adet: true, fiyat: 90, azFiyat: null };
  const tavuk = { key: 'p:901', ad: 'Tas Kebabı', tip: 'yemek', adet: false, fiyat: 305, azFiyat: 200 };
  assert.equal(M.adetliMi(kofte), true);
  assert.equal(M.adetliMi(tavuk), false);
  assert.equal(M.adetliMi({ ...kofte, azFiyat: 60 }), false, 'az porsiyonu olan adet sayılmaz');
  let a = M.sepeteEkle([], kofte, 'tam', 2);
  assert.equal(a[0].adetli, true);
  assert.deepEqual(M.kalemSatirlari(a[0]), ['2 adet Ev Köftesi — 180 ₺', '   90 ₺ / adet']);
  a = M.sepeteEkle(a, tavuk, 'tam');
  assert.equal(a[1].adetli, undefined);
  assert.equal(M.kalemSatirlari(a[1])[0], '1× Tas Kebabı — 305 ₺');
  console.log('Adet ürün testleri geçti ✓');
}

// Siparişini grupla
{
  const G = await import('../src/grup.js');
  const mn = { urunler: [{ key: 'p:1', kat: 'yemek' }, { key: 'p:2', kat: 'yemek' }, { key: 'p:9', kat: 'icecek' }] };
  const kl = (uid, key, ad, adet, ek = {}) => ({ uid, tip: 'urun', key, ad, porsiyon: 'tam', adet, birim: 100, not: '', ...ek });
  const sp = [kl('a', 'p:1', 'Tavuk Sote', 1), kl('b', 'p:2', 'Pilav', 3), kl('c', 'p:9', 'Ayran', 2)];
  assert.equal(G.grupDurumu(G.BOS_GRUP, [sp[0], sp[2]], mn).gerekli, false, 'tek yemek + içecek sorulmaz');
  assert.deepEqual(G.grupDurumu(G.BOS_GRUP, sp, mn), { gerekli: true, kalan: 0, tamam: false });
  let g = { ...G.BOS_GRUP, mod: 'toplu', adlar: ['Ayşe *'] };
  assert.equal(G.grupDurumu(g, sp, mn).kalan, 4);
  g = G.ata(g, sp[0], 0, 1); g = G.ata(g, sp[1], 0, 1); g = G.ata(g, sp[1], 1, 2); g = G.ata(g, sp[1], 2, 0);
  assert.equal(G.grupDurumu(g, sp, mn).tamam, true, 'içecek seçmek zorunlu değil');
  const ge = G.kimeEkle(g, sp, mn);
  assert.deepEqual(ge[1].kime, ['1. Kişi (Ayşe)', '2. Kişi', 'Ortaya']);
  assert.deepEqual(ge[2].kime, ['Ortaya', 'Ortaya']);
  const mus = { ad: 'A', blok: 'A', kat: '5', daire: '497', telefon: '05320000000' };
  const gv = M.siparisGovdesi(ge, mus, 'nakit', '');
  assert.deepEqual(gv.kalemler[0].kime, ['1. Kişi (Ayşe)']);
  assert.equal(gv.toplam, M.sepetToplam(sp), 'toplam değişmez');
  assert.ok(!('kime' in M.siparisGovdesi(sp, mus, 'nakit', '').kalemler[0]));
  const ms = M.whatsappMesaji({ kod: 1, sepet: ge, musteri: mus, odemeAd: 'Nakit', not: '' });
  assert.ok(ms.indexOf('*1. Kişi (Ayşe)*') < ms.indexOf('*2. Kişi*') && ms.indexOf('*2. Kişi*') < ms.indexOf('*Ortaya*'));
  assert.ok(ms.includes('600 ₺'));
  assert.equal(G.grupDurumu({ ...g, kisi: 1 }, sp, mn).kalan, 1, 'kişi azalınca boşa düşen yeniden sorulur');
  assert.ok(M.whatsappMesaji({ kod: 1, sepet: G.kimeEkle({ ...g, mod: 'tek' }, sp, mn), musteri: mus, odemeAd: 'Nakit', not: '' }).includes('*Tek kişilik sipariş*'));
  const kf = kl('k', 'p:1', 'Köfte', 4, { adetli: true });
  assert.deepEqual(G.birimler(G.ata(g, kf, 0, 2), kf), [2, 2, 2, 2]);
  console.log(ms); console.log('gruplama testleri geçti ✓');
}

// Perpa dışı adres
{
  const d = { ad: 'Ali', telefon: '05320000000', dis: true, tabela: 'Yıldız · Elektrik', acikAdres: 'Darülaceze Cd.\nNo 12 Kat 3', blok: 'A', kat: '5', daire: '1' };
  assert.deepEqual(M.formHatalari(d), {});
  assert.deepEqual(Object.keys(M.formHatalari({ ...d, tabela: '', acikAdres: 'x' })), ['tabela', 'acikAdres']);
  const kk = [{ tip: 'urun', key: 'p:1', ad: 'X', adet: 1, birim: 5, not: '' }];
  assert.deepEqual(M.siparisGovdesi(kk, d, 'nakit', '').musteri, { ad: 'Ali', telefon: '0532 000 00 00', dis: true, tabela: 'Yıldız Elektrik', adres: 'Darülaceze Cd. No 12 Kat 3' });
  assert.ok(M.whatsappMesaji({ kod: 1, sepet: kk, musteri: d, odemeAd: 'Nakit', not: '' }).includes('*Adres (Perpa dışı):* Yıldız Elektrik, Darülaceze Cd. No 12 Kat 3'));
  assert.equal(M.siparisGovdesi(kk, { ...d, dis: false }, 'nakit', '').musteri.blok, 'A');
  console.log('Perpa dışı adres testleri geçti ✓');
}

// Sipariş tercihleri
{
  const T = await import('../src/tercih.js');
  const mn = { urunler: [{ key: 'p:1', kat: 'sicak', alt: 'sicak' }, { key: 'p:2', kat: 'sandvic' }] };
  const sicak = [{ tip: 'urun', key: 'p:1' }]; const soguk = [{ tip: 'urun', key: 'p:2' }];
  assert.equal(T.gorunenTercihler(sicak, mn)[0].id, 'catal');
  assert.deepEqual(T.gorunenTercihler(soguk, mn).map((x) => x.id), ['catal', 'pecete']);
  let t = T.tercihDegis(T.BOS_TERCIH, 'ekmeksiz'); t = T.tercihDegis(t, 'kepek'); t = T.tercihDegis(t, 'catal');
  assert.deepEqual(t.secili, ['kepek', 'catal'], 'ekmek seçenekleri birbirini kapatır');
  assert.equal(T.tercihNotu({ ...t, not: ' az · tuzlu ' }, sicak, mn), 'Çatal bıçak istemiyorum, Varsa kepek ekmek — az tuzlu');
  assert.equal(T.tercihNotu(t, soguk, mn), 'Çatal bıçak istemiyorum', 'sıcak yemek çıkınca ekmek tercihi düşer');
  assert.ok(T.tercihNotu({ secili: T.TERCIHLER.map((x) => x.id), not: 'x'.repeat(500) }, sicak, mn).length <= 300);
  assert.equal(T.tercihNotu(T.BOS_TERCIH, sicak, mn), '');
  console.log('tercih testleri geçti ✓');
}

// Fotoğraftaki kalan hapı (hızlı stok)
assert.equal(M.kalanRozeti({ tip: 'yemek', adet: true }), null, 'sayı verilmemişse hap yok');
assert.equal(M.kalanRozeti({ tip: 'yemek', adet: true, stok: { tam: 1 } }), 'Son 1 adet');
assert.equal(M.kalanRozeti({ tip: 'yemek', stok: { tam: 3 } }), 'Son 3 porsiyon');
assert.equal(M.kalanRozeti({ tip: 'urun', stok: { tam: 2 } }), 'Son 2 adet');
assert.equal(M.kalanRozeti({ tip: 'yemek', azFiyat: 65, stok: { tam: 3, az: 2 } }), null, 'az/tam: sayı düğmede');
assert.equal(M.kalanRozeti({ tip: 'yemek', adet: true, stok: { tam: 0 } }), null, 'bitince Tükendi');
console.log('kalan hapı testleri geçti ✓');

// Ekmekte hızlı stok ("1 kaldı"): aynı ekmeği kullanan bütün sandviçler birlikte sayılır
{
  const bb = { kod: 'buyuk-beyaz', boy: 'buyuk', ekmekKey: 'm:b', ad: 'Büyük Beyaz Baget Ekmeği', kisa: 'Büyük Beyaz', stok: { tam: 2 } };
  const nb = { kod: 'normal-beyaz', boy: 'normal', ekmekKey: 'm:b', ad: 'Küçük Beyaz', kisa: 'Küçük Beyaz' };
  const menu = { urunler: [{ key: 'ol:1', tip: 'sandvic', boylar: { buyuk: {}, normal: {} } }], byo: { ekmekler: [], malzemeler: [] }, ekmekKartlari: [bb, nb] };
  const hazir = { uid: 'a', tip: 'sandvic', key: 'ol:1', ad: 'Sosis', boy: 'buyuk', ekmek: { key: 'm:b', kod: 'buyuk-beyaz' }, adet: 1 };
  const kendi = { uid: 'b', tip: 'byo', ad: 'Kendi', boy: 'buyuk', ekmek: { key: 'm:b' }, malzemeler: [{ key: 'b:9', ad: 'Kaşar', adet: 1 }], adet: 1 };
  assert.equal(M.ekmekEklenebilir([], menu, bb), 2);
  assert.equal(M.ekmekEklenebilir([hazir], menu, bb), 1);
  assert.equal(M.ekmekEklenebilir([hazir, kendi], menu, bb), 0);
  assert.equal(M.ekmekEklenebilir([hazir, kendi], menu, nb), Infinity, 'sayısız ekmek sınırsız');
  assert.equal(M.ekmekEklenebilir([], menu, null), Infinity, 'ekmeksiz kalem sınırsız');
  assert.equal(M.sepetSorunlari([hazir, kendi], menu).length, 0);
  assert.deepEqual(M.sepetSorunlari([{ ...hazir, adet: 2 }, kendi], menu).map((x) => x.neden), Array(2).fill('Büyük Beyaz ekmekten en fazla 2 adet kaldı'));
  assert.equal(M.ekmekEngelli({ ...bb, stok: { tam: 0 } }), true);
  const firinda = { ...bb, stok: { tam: 0 }, tukendi: M.bugun(), tukendiBitis: Date.now() + 60000 };
  assert.equal(M.ekmekEngelli(firinda), false, 'süre verilen ekmek seçilebilir');
  assert.equal(M.ekmekEklenebilir([hazir, kendi], menu, firinda), Infinity);
  console.log('ekmek hızlı stok testleri geçti ✓');
}

{
  const { siparisDurumu: sd, saatEki } = await import('../src/mantik.js');
  const gunler = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ acik: i !== 6, acilis: '07:00', kapanis: '17:00' }));
  const t = (x) => new Date(`${x}:00+03:00`);
  const bak = (x, site = {}) => sd({ gunler, ...site }, '08:00', '17:00', t(x));
  const esit = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
  esit(bak('2026-12-26T20:29').acilacak, { gun: 'Pazartesi', saat: '07:00' });
  esit(bak('2026-12-27T12:00').acilacak, { gun: 'Yarın', saat: '07:00' });
  esit(bak('2026-12-28T06:00').acilacak, { gun: 'Bugün', saat: '07:00' });
  esit(bak('2026-12-28T12:00').acik, true);
  esit(bak('2026-12-26T20:29', { kapaliMesaj: 'Tatildeyiz' }).acilacak, null);
  esit(bak('2026-12-28T12:00', { siparisAcik: false }).acilacak ?? null, null);
  esit(['07:00', '09:00', '08:30', '08:15'].map(saatEki), ['de', 'da', 'da', 'te']);
  console.log('kapalı şeridi testleri geçti ✓');
}
{
  const { hazirNotDegis: d, hazirNotVar: v } = await import('../src/tercih.js');
  assert.equal(d('', 'Turşusuz'), 'Turşusuz');
  assert.equal(d('ortadan kes', 'Az soslu'), 'ortadan kes, Az soslu');
  assert.equal(d('Turşusuz, Az soslu', 'Bol soslu'), 'Turşusuz, Bol soslu'); // az ve bol birlikte olmaz
  assert.equal(d('Turşusuz, ortadan kes', 'Turşusuz'), 'ortadan kes');
  assert.equal(d('12345', 'Turşusuz', 8), '12345'); // sığmazsa müşterinin yazdığı kesilmez
  assert.equal(v('Az soslu, x', 'Az soslu'), true);
  console.log('hazır not testleri geçti ✓');
}
{
  const { yanindaKahvaltiMi: y, tukenensiz: t, bugun } = await import('../src/mantik.js');
  const menu = { tabak: { malzemeler: [{ key: 't:1', ad: 'Bal', fiyat: 20 }, { key: 't:2', ad: 'Kaşar', fiyat: 30, tukendi: bugun() }] } };
  assert.equal(y(menu, { tip: 'urun', kat: 'sahanda', alt: 'omlet' }), true);
  assert.equal(y(menu, { tip: 'urun', kat: 'kahvalti', alt: 'menemen' }), true);
  assert.equal(y(menu, { tip: 'urun', kat: 'kahvalti', alt: 'tabak' }), false);
  assert.equal(y({}, { tip: 'urun', kat: 'sahanda' }), false);
  assert.deepEqual(Object.keys(t(menu.tabak, { 't:1': 2, 't:2': 1 })), ['t:1']);
  console.log('yanında kahvaltı testleri geçti ✓');
}
{
  const { malzemeGrubu: g, malzemeBolumleri: b } = await import('../src/malzemeGrup.js');
  const bek = { 'Zeytin Ezmesi': 'surme', 'Kesik Siyah Zeytin': 'sebze', 'Krem Peynir': 'surme', 'Beyaz Peynir': 'peynir', 'Eski Kaşar': 'peynir', 'Amerikan Salatası': 'surme', Bal: 'tatli', Kaymak: 'tatli', 'Çikolata': 'tatli',
    'Ton Balığı': 'et', 'Dana Jambon': 'et', 'Köfte': 'et', 'Soya Soslu Tavuk': 'et', 'Sosis Patates Biber': 'et', 'Haşlanmış Yumurta': 'et', 'Tatlı Biber': 'sebze', 'Mısır': 'sebze', 'KIVIRCIK': 'sebze', 'Çedar': 'peynir', 'Tereyağı': 'surme', 'Simit': 'diger' };
  Object.entries(bek).forEach(([ad, k]) => assert.equal(g({ ad }), k, ad));
  assert.deepEqual(b([{ ad: 'Bal' }, { ad: 'Roka' }, { ad: 'Domates' }]).map((x) => [x.key, x.uyeler.length]), [['sebze', 2], ['tatli', 1]]);
  console.log('malzeme bölümü testleri geçti ✓');
}
