// Sipariş tercihleri (ödemenin üstündeki haplar) + müşterinin kendi notu → tek sipariş notu.
// Emojiler sadece ekranda; mesajda / fişte bozulmasın diye nota yalnız yazı gider.
export const BOS_TERCIH = { secili: [], not: '' };
export const NOT_UZUN = 180; // sunucu notun tamamını 300 karakterde keser
export const TERCIHLER = [
  { id: 'catal', satir: 1, emoji: '🍴', ad: 'Çatal bıçak istemiyorum', son: '♻️' },
  { id: 'pecete', satir: 1, emoji: '🧻', ad: 'Bol peçete' },
  { id: 'ekmeksiz', satir: 2, emoji: '🚫🥖', ad: 'Ekmek istemiyorum', sicak: true, karsi: 'kepek' },
  { id: 'kepek', satir: 2, emoji: '🍞', esmer: true, ad: 'Varsa kepek ekmek', sicak: true, karsi: 'ekmeksiz' },
];
// Dokununca nota yazılan hazır kısa notlar (Hasret, 31 Aralık: müşteriler not yazmıyor, kolay olsun)
export const SOS_NOTLARI = ['Az soslu', 'Bol soslu'];
export const SANDVIC_NOTLARI = ['Turşusuz', ...SOS_NOTLARI];
const KARSI_NOT = { 'Az soslu': 'Bol soslu', 'Bol soslu': 'Az soslu' };
const parcala = (not) => String(not || '').split(',').map((x) => x.trim()).filter(Boolean);
export const hazirNotVar = (not, ad) => parcala(not).includes(ad);
// Nottaysa çıkarır, değilse sonuna ekler; müşterinin kendi yazdığına dokunmaz. Sığmıyorsa not olduğu gibi kalır.
export function hazirNotDegis(not, ad, enUzun) {
  const p = parcala(not);
  const yeni = (p.includes(ad) ? p.filter((x) => x !== ad) : [...p.filter((x) => x !== KARSI_NOT[ad]), ad]).join(', ');
  return enUzun && yeni.length > enUzun ? not : yeni;
}
// Ekmek hapları sıcak yemeğin yanındaki somun ekmek içindir; sandviç / tatlı / içecek siparişinde çıkmaz
const sicakVar = (sepet, menu) => sepet.some((k) => {
  if (k.tip !== 'urun' || k.salata) return false;
  const u = menu?.urunler?.find((x) => x.key === k.key);
  return u?.kat === 'sicak' && !/^tatli/.test(u.alt || '');
});
export const gorunenTercihler = (sepet, menu) => { const s = sicakVar(sepet, menu); return TERCIHLER.filter((t) => !t.sicak || s); };
export function tercihDegis(t, id) {
  if (t.secili.includes(id)) return { ...t, secili: t.secili.filter((x) => x !== id) };
  const karsi = TERCIHLER.find((x) => x.id === id)?.karsi;
  return { ...t, secili: [...t.secili.filter((x) => x !== karsi), id] };
}
export function tercihNotu(t, sepet, menu) {
  const secilen = gorunenTercihler(sepet, menu).filter((x) => t.secili.includes(x.id)).map((x) => x.ad).join(', ');
  const not = String(t.not || '').replace(/·/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NOT_UZUN);
  return [secilen, not].filter(Boolean).join(' — ');
}
