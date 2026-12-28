// Kategori kartının sağ altındaki ürün görseli (/public/kategori).
// Yemekler: beyaz fonlu, tek karede çekilmiş fotoğraf — kesilmez, beyaz kartla kaynaşır, kartın dışına taşmaz.
// İçecekler: arka plansız grup, gölgesi görselin içinde (sağa, zemine düşer); şeridin sadece üstünden taşar.
const FOTO = {
  sandvic: { buyuk: 'sandvic-buyuk', orta: 'sandvic' },
  sicak: { buyuk: 'sicak-buyuk', orta: 'sicak' },
  kahvalti: { buyuk: 'kahvalti', orta: 'kahvalti' },
  sahanda: { buyuk: 'sahanda', orta: 'sahanda' },
  salata: { buyuk: 'salata', orta: 'salata' },
  icecek: { serit: 'icecek-golgeli' },
};

export const kategoriGorseliVar = (key, tur) => !!FOTO[key]?.[tur];

export function KategoriGorsel({ katKey, tur }) {
  if (!kategoriGorseliVar(katKey, tur)) return null;
  return <img className="kg-foto" src={`/kategori/${FOTO[katKey][tur]}.webp?v=2`} alt="" decoding="async" />;
}
