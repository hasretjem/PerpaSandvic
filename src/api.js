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
export async function menuGetir() {
  try {
    const m = await rpc('web_menu_oku');
    if (m && m.kategoriler) {
      try { localStorage.setItem(MENU_KOPYA, JSON.stringify(m)); } catch { /* yer yok */ }
      return m;
    }
    throw new Error('Menü henüz yayınlanmadı');
  } catch (e) {
    try {
      const k = JSON.parse(localStorage.getItem(MENU_KOPYA) || 'null');
      if (k) return { ...k, eski: true };
    } catch { /* bozuk kopya */ }
    throw e;
  }
}

export const siparisVer = (p) => rpc('siparis_ver', { p });
export const siparisDurum = (id) => rpc('siparis_durum', { p_id: id });
