import assert from 'node:assert';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// kaynak dosyalar uzantısız import kullandığı için geçici kopyada denenir
const d = mkdtempSync(join(tmpdir(), 'tasima-'));
writeFileSync(join(d, 'depo.mjs'), readFileSync(new URL('../src/depo.js', import.meta.url)));
writeFileSync(join(d, 'tasima.mjs'), readFileSync(new URL('../src/tasima.js', import.meta.url), 'utf8').replace("'./depo'", "'./depo.mjs'"));
let k = {};
globalThis.localStorage = { getItem: (a) => k[a] ?? null, setItem: (a, v) => { k[a] = String(v); } };
let gidilen = null;
globalThis.history = { replaceState: (_a, _b, h) => { location.hash = h; } };
const yer = (hostname, hash) => { globalThis.location = { hostname, hash, replace: (u) => { gidilen = u; } }; };
const t = await import(join(d, 'tasima.mjs'));
const doldur = (n) => ({
  perpa_sepet: JSON.stringify([{ uid: 1, ad: 'Şiş köfte 🥖', adet: 2 }]),
  perpa_musteri: JSON.stringify({ ad: 'Örnek Müşteri', blok: 'A', kat: '5', daire: '497', telefon: '0500', odeme: 'nakit' }),
  perpa_gecmis: JSON.stringify(Array.from({ length: n }, (_, i) => ({ id: `s${i}`, sepet: [{ ad: 'Çorba'.repeat(200), adet: 1 }] }))),
});
const saglik = (ok) => { globalThis.fetch = async () => { if (!ok) throw new Error('kapalı'); return { ok: true, json: async () => ({ perpa: true }) }; }; };

// yeni adres açılmıyorsa eski sitede kal
k = doldur(2); saglik(false); yer('perpasandvic.hasretcem23.workers.dev', '#/sepet');
assert.equal(await t.yeniAdreseGec(), false); assert.equal(gidilen, null);
// yeni adreste ve deneme adreslerinde yönlenme yok
saglik(true);
for (const h of ['perpasandvic.com', 'deneme-perpasandvic.hasretcem23.workers.dev', 'localhost']) { yer(h, ''); assert.equal(await t.yeniAdreseGec(), false); }
// geçiş: bilgiler ve açık sayfa aynen gelir
yer('perpasandvic.hasretcem23.workers.dev', '#/sepet');
assert.equal(await t.yeniAdreseGec(), true);
assert.ok(gidilen.startsWith('https://perpasandvic.com/#tasi='));
const eski = k; const hash = gidilen.slice(gidilen.indexOf('#'));
k = {}; yer('perpasandvic.com', hash); t.tasinaniAl();
for (const a of Object.keys(eski)) assert.deepEqual(JSON.parse(k[a]), JSON.parse(eski[a]));
assert.equal(location.hash, '#/sepet');
// ikinci gelişte, boşaltılmış sepet geri dolmaz
k.perpa_sepet = '[]'; yer('perpasandvic.com', hash); t.tasinaniAl(); assert.equal(k.perpa_sepet, '[]');
// yeni adreste girilmiş müşteri bilgisi ezilmez
k = { perpa_musteri: '{"ad":"Yeni","telefon":"1"}' }; yer('perpasandvic.com', hash); t.tasinaniAl(); assert.equal(JSON.parse(k.perpa_musteri).ad, 'Yeni');
// uzun geçmiş sığdırılır, bozuk veri siteyi düşürmez
k = doldur(120); yer('perpasandvic.hasretcem23.workers.dev', ''); await t.yeniAdreseGec(); assert.ok(gidilen.length < 60100);
assert.ok(t.tasimaCoz(gidilen.slice(gidilen.indexOf('#'))).gecmis.length > 0);
yer('perpasandvic.com', '#tasi=bozuk!!'); t.tasinaniAl(); assert.equal(location.hash, '#/');
console.log('Adres taşıma testleri geçti ✓');
