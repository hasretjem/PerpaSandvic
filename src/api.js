// Supabase'e doğrudan (kütüphanesiz) istek: sadece izin verilen fonksiyonlar çağrılır.
import { SUPABASE_URL, SUPABASE_KEY } from './ayarlar';

async function rpc(ad, govde) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${ad}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(govde || {}),
  });
  const metin = await r.text();
  let veri = null;
  try { veri = metin ? JSON.parse(metin) : null; } catch { veri = metin; }
  if (!r.ok) throw new Error((veri && veri.message) || 'Bağlantı hatası');
  return veri;
}

const MENU_KOPYA = 'perpa_menu_kopya';
// Aynı adlı malzeme (Kendi Sandviçini Yap ↔ Kendi Tabağını Yap) tek fotoğrafla yetinsin.
// Hippos da bunu yapıyor; eski sürümde kalmış bir kasa yayınlasa bile sitede eksik kalmasın.
export function malzemeFotoPaylas(m) {
  const listeler = [m?.byo?.malzemeler || [], m?.tabak?.malzemeler || []].flat();
  const ad = (x) => String(x.ad || '').replace(/\(.*?\)/g, ' ').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
  const kaynak = new Map();
  listeler.forEach((x) => { if (x.foto && !kaynak.has(ad(x))) kaynak.set(ad(x), x); });
  listeler.forEach((x) => {
    const k = kaynak.get(ad(x));
    if (x.foto || !k) return;
    x.foto = k.foto;
    if (k.dekupe) { x.dekupe = true; x.grup = k.grup; x.zemin = k.zemin; }
  });
  return m;
}
// Hazır salataların yeni fotoğrafları (Hasret 21 Aralık'ta onayladı); siteyle birlikte gelir, Hippos'taki eski fotoğrafın yerine geçer
const HAZIR_SALATA_FOTO = [
  [/kar[ıi][şs][ıi]k/i, null],
  [/ka[şs]ar/i, 'kasar-peynirli'],
  [/[şs]i?n[ıi]tzel/i, 'sinitzelli'],
  [/soya/i, 'soya-tavuklu'],
  [/tiftik/i, 'tiftik-tavuklu'],
  [/ton/i, 'ton-balikli'],
  [/beyaz peynir/i, 'beyaz-peynirli'],
  [/sade/i, 'sade'],
];
export function hazirSalataFoto(m) {
  // Hazır salatanın fotoğrafı Hippos'tan gelir (Web Menü › Salatalar); Hippos boş gönderirse sitedeki hazır kase fotoğrafı
  (m?.urunler || []).forEach((u) => {
    if (u.kat !== 'salata' || !u.ad || u.foto) return;
    const e = HAZIR_SALATA_FOTO.find(([re]) => re.test(u.ad));
    if (!e || !e[1]) return;
    u.foto = `/salata/hazir/${e[1]}.webp?v=2`;
    u.dekupe = false;
  });
  return m;
}
export async function menuGetir() {
  try {
    const m = await rpc('web_menu_oku');
    if (m && m.kategoriler) {
      try { localStorage.setItem(MENU_KOPYA, JSON.stringify(m)); } catch { /* yer yok */ }
      return hazirSalataFoto(malzemeFotoPaylas(m));
    }
    throw new Error('Menü henüz yayınlanmadı');
  } catch (e) {
    try {
      const k = JSON.parse(localStorage.getItem(MENU_KOPYA) || 'null');
      if (k) return hazirSalataFoto(malzemeFotoPaylas({ ...k, eski: true }));
    } catch { /* bozuk kopya */ }
    throw e;
  }
}

export const siparisVer = (p) => rpc('siparis_ver', { p });
// Sunucu Perpa dışı adres kabul ediyor mu? (supabase/perpa-disi.sql çalıştırılınca açılır; yoksa düğme görünmez)
let disSoz = null;
export const perpaDisiAcikMi = () => {
  disSoz ||= rpc('site_ozellik').then((o) => o?.perpaDisi === true).catch(() => { disSoz = null; return false; });
  return disSoz;
};
export const siparisDurum = (id) => rpc('siparis_durum', { p_id: id });
