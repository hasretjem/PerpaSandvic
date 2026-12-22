// Siparişini grupla: hangi ürün kimin? (mutfak kişi kişi kaplara koyar)
// grup = { mod: '' | 'tek' | 'toplu', kisi, adlar: [], atama: { [kalem uid]: [adet başına kişi no | 0 = ortaya] } }
export const BOS_GRUP = { mod: '', kisi: 2, adlar: [], atama: {} };
export const EN_COK_KISI = 12;
export const TEK_ETIKET = 'Tek kişilik';
export const ORTAYA = 'Ortaya';

const adTemiz = (a) => String(a || '').replace(/[*\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 16);
export const kisiAdi = (g, no) => adTemiz(g.adlar?.[no - 1]) || `${no}. Kişi`;
export function kisiEtiketi(g, no) {
  if (!no) return ORTAYA;
  const ad = adTemiz(g.adlar?.[no - 1]);
  return `${no}. Kişi${ad ? ` (${ad})` : ''}`;
}
export const icecekKalemiMi = (k, menu) => k.tip === 'urun' && menu?.urunler?.find((u) => u.key === k.key)?.kat === 'icecek';

// Kalemin her adedi kime ait: kişi no, 0 = ortaya, null = seçilmedi. Kişi sayısı azaltılınca boşa düşenler yeniden sorulur.
export function birimler(g, k) {
  const a = g.atama?.[k.uid] || [];
  return Array.from({ length: k.adet }, (_, i) => (Number.isInteger(a[i]) && a[i] >= 0 && a[i] <= g.kisi ? a[i] : null));
}
export function ata(g, k, i, no) {
  const b = birimler(g, k);
  b[i] = no;
  // Adetle satılanlarda (köfte vb.) kalan boş adetler de aynı kişiye yazılır, istenirse tek tek değiştirilir
  if (k.adetli) for (let j = i + 1; j < b.length; j++) if (b[j] == null) b[j] = no;
  return { ...g, atama: { ...g.atama, [k.uid]: b } };
}
// Sepette içecek dışında en az iki şey varsa sorulur
export function grupDurumu(g, sepet, menu) {
  const yemek = sepet.filter((k) => !icecekKalemiMi(k, menu));
  const gerekli = yemek.reduce((t, k) => t + k.adet, 0) > 1;
  const kalan = g.mod === 'toplu' ? yemek.reduce((t, k) => t + birimler(g, k).filter((x) => x == null).length, 0) : 0;
  return { gerekli, kalan, tamam: !gerekli || g.mod === 'tek' || (g.mod === 'toplu' && kalan === 0) };
}
// Siparişle gidecek hali: kaleme adet sayısı kadar etiket (seçilmeyen içecek ortaya). Sorulmadıysa sepet aynen döner.
export function kimeEkle(g, sepet, menu) {
  if (!grupDurumu(g, sepet, menu).gerekli || !g.mod) return sepet;
  return sepet.map((k) => ({ ...k, kime: birimler(g, k).map((no) => (g.mod === 'tek' ? TEK_ETIKET : kisiEtiketi(g, no))) }));
}
// Kişi kişi ayırır: [{ ad, kalemler }] — kişi sırasıyla, ortaya en sonda
export function kimeGruplari(sepet) {
  const m = new Map();
  sepet.forEach((k) => {
    const say = new Map();
    (k.kime || []).forEach((e) => say.set(e, (say.get(e) || 0) + 1));
    say.forEach((adet, e) => { if (!m.has(e)) m.set(e, []); m.get(e).push({ ...k, adet }); });
  });
  const sira = (e) => parseInt(e, 10) || 999;
  return [...m].sort((a, b) => sira(a[0]) - sira(b[0])).map(([ad, kalemler]) => ({ ad, kalemler }));
}
