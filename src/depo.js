// Telefonda saklanan bilgiler: sepet, müşteri bilgisi, geçmiş siparişler (üyelik yok).
const ANAHTAR = { sepet: 'perpa_sepet', musteri: 'perpa_musteri', gecmis: 'perpa_gecmis', grup: 'perpa_grup' };

function oku(k, varsayilan) {
  try {
    const v = JSON.parse(localStorage.getItem(k) || 'null');
    return v ?? varsayilan;
  } catch {
    return varsayilan;
  }
}
function yaz(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* özel mod / yer yok */ }
}

export const sepetOku = () => oku(ANAHTAR.sepet, []);
export const sepetYaz = (s) => yaz(ANAHTAR.sepet, s);
export const musteriOku = () => oku(ANAHTAR.musteri, { ad: '', blok: '', kat: '', daire: '', telefon: '', odeme: '' });
export const musteriYaz = (m) => yaz(ANAHTAR.musteri, m);
// Kişi kişi gruplama: sepetle birlikte yaşar, sepet boşalınca sıfırlanır
export const grupOku = () => oku(ANAHTAR.grup, {});
export const grupYaz = (g) => yaz(ANAHTAR.grup, g);
export const gecmisOku = () => oku(ANAHTAR.gecmis, []);
export const gecmisYaz = (g) => yaz(ANAHTAR.gecmis, g);
export function gecmiseEkle(kayit) {
  const g = [kayit, ...gecmisOku().filter((x) => x.id !== kayit.id)].slice(0, 30);
  yaz(ANAHTAR.gecmis, g);
  return g;
}
