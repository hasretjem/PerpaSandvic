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
export async function menuGetir() {
  try {
    const m = await rpc('web_menu_oku');
    if (m && m.kategoriler) {
      try { localStorage.setItem(MENU_KOPYA, JSON.stringify(m)); } catch { /* yer yok */ }
      return malzemeFotoPaylas(m);
    }
    throw new Error('Menü henüz yayınlanmadı');
  } catch (e) {
    try {
      const k = JSON.parse(localStorage.getItem(MENU_KOPYA) || 'null');
      if (k) return malzemeFotoPaylas({ ...k, eski: true });
    } catch { /* bozuk kopya */ }
    throw e;
  }
}

export const siparisVer = (p) => rpc('siparis_ver', { p });
export const siparisDurum = (id) => rpc('siparis_durum', { p_id: id });
