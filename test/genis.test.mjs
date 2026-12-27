import assert from 'node:assert/strict';
import { kartDizilimi } from '../src/genis.js';

const K = ['kahvalti', 'sahanda', 'sandvic', 'sicak', 'salata', 'icecek'].map((key) => ({ key }));
const ad = (d) => [d.buyukler.map((k) => k.key), d.kucukler.map((k) => k.key)];
// Sabah: Kahvaltı büyük, Sıcak Yemekler küçüklerin başında
assert.deepEqual(ad(kartDizilimi(K, 'kahvalti', false)), [['kahvalti', 'sandvic'], ['sicak', 'sahanda', 'salata', 'icecek']]);
assert.deepEqual(ad(kartDizilimi(K, 'kahvalti', true)), [['kahvalti', 'sandvic'], ['sicak', 'sahanda', 'salata', 'icecek']]);
// Öğle ve ikindi: Sıcak Yemekler büyük
assert.deepEqual(ad(kartDizilimi(K, 'sicak', true)), [['sicak', 'sandvic'], ['kahvalti', 'sahanda', 'salata', 'icecek']]);
assert.deepEqual(ad(kartDizilimi(K, 'sandvic', true)), [['sicak', 'sandvic'], ['kahvalti', 'sahanda', 'salata', 'icecek']]);
// Mutfak menüyü göndermediyse Kahvaltı büyük kalır
assert.deepEqual(ad(kartDizilimi(K, 'sandvic', false))[0], ['kahvalti', 'sandvic']);
// Kategori kapatılmış ya da yeni eklenmiş olabilir: hiçbir kategori kaybolmaz
const eksik = kartDizilimi(K.filter((k) => !['kahvalti', 'sicak'].includes(k.key)), 'sicak', true);
assert.equal(eksik.buyukler.length + eksik.kucukler.length, 4);
assert.equal(eksik.buyukler.length, 2);
assert.equal(kartDizilimi([...K, { key: 'tatli' }], 'sicak', true).kucukler.length, 5);
assert.deepEqual(ad(kartDizilimi([], 'sicak', true)), [[], []]);
console.log('bilgisayar kart dizilimi testleri geçti ✓');

// Hafta sonu sıcak yemek yok: cumartesi ve pazar "Hafta içi her gün" yazar, hafta içi yazmaz
{
  const { sicakYokGunu } = await import('../src/mantik.js');
  const g = (t) => sicakYokGunu({ mutfakTarihi: null }, new Date(`${t}T12:00:00+03:00`));
  const beklenen = { '2026-12-25': false, '2026-12-26': true, '2026-12-27': true, '2026-12-28': false };
  for (const [t, v] of Object.entries(beklenen)) if (g(t) !== v) throw new Error(`hafta sonu sıcak yemek: ${t}`);
  console.log('hafta sonu sıcak yemek testleri geçti ✓');
}
