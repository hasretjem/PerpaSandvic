// Telefonda saklanan bilgiler: sepet, müşteri bilgisi, geçmiş siparişler (üyelik yok).
const ANAHTAR = { sepet: 'perpa_sepet', musteri: 'perpa_musteri', gecmis: 'perpa_gecmis', grup: 'perpa_grup', tercih: 'perpa_son_tercih', grupTanitim: 'perpa_grup_tanitim' };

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
// Son siparişte seçilen haplar: yeni siparişte seçili gelmez, sadece renkle hatırlatılır
export const sonTercihOku = () => { const l = oku(ANAHTAR.tercih, []); return Array.isArray(l) ? l : []; };
export const sonTercihYaz = (l) => yaz(ANAHTAR.tercih, l);
// Grup siparişi tanıtımı okundu mu (okununca ana sayfadaki banner en sona geçer)
export const grupTanitimOkundu = () => oku(ANAHTAR.grupTanitim, false) === true;
export const grupTanitimYaz = () => yaz(ANAHTAR.grupTanitim, true);
export const gecmisOku = () => oku(ANAHTAR.gecmis, []);
export const gecmisYaz = (g) => yaz(ANAHTAR.gecmis, g);
export function gecmiseEkle(kayit) {
  const g = [kayit, ...gecmisOku().filter((x) => x.id !== kayit.id)].slice(0, 30);
  yaz(ANAHTAR.gecmis, g);
  return g;
}
