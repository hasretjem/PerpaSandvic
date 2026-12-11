// Perpa Sandviç sitesi: statik dosyaları sunar + ürün fotoğrafı yükleme/sunma (Cloudflare R2).
//  POST /api/foto  (başlık: x-kasa-anahtari) → fotoğrafı R2'ye yazar, { yol: '/f/<ad>' } döner. Sadece Hippos (kasa anahtarı) yükleyebilir.
//  GET  /f/<ad>    → fotoğrafı uzun süreli önbellekle sunar (R2 → tarayıcı, indirme ücreti yok)
const SUPABASE_URL = 'https://vbammudduwqspiwxwudn.supabase.co';
const SUPABASE_KEY = 'sb_publishable_U4oYzn_pN5JSiYdr9-yd7A_-Jqzn2H2';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, x-kasa-anahtari',
};
const dogrulananlar = new Set();

async function kasaMi(anahtar) {
  if (!anahtar || anahtar.length < 20) return false;
  if (dogrulananlar.has(anahtar)) return true;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/kasa_ayarlar`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_anahtar: anahtar }),
  });
  if (r.ok) dogrulananlar.add(anahtar);
  return r.ok;
}

const json = (veri, durum = 200) => new Response(JSON.stringify(veri), { status: durum, headers: { 'Content-Type': 'application/json', ...CORS } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/foto') {
      if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
      if (request.method !== 'POST') return json({ hata: 'POST gerekli' }, 405);
      if (!(await kasaMi(request.headers.get('x-kasa-anahtari')))) return json({ hata: 'Yetkisiz' }, 401);
      const tur = request.headers.get('content-type') || '';
      if (!/^image\/(webp|jpeg|png)$/.test(tur)) return json({ hata: 'Sadece webp/jpeg/png' }, 415);
      const govde = await request.arrayBuffer();
      if (govde.byteLength > 3 * 1024 * 1024) return json({ hata: 'Dosya çok büyük (en çok 3 MB)' }, 413);
      const uzanti = tur.split('/')[1].replace('jpeg', 'jpg');
      const ad = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${uzanti}`;
      await env.FOTO.put(ad, govde, { httpMetadata: { contentType: tur, cacheControl: 'public, max-age=31536000, immutable' } });
      return json({ yol: `/f/${ad}` });
    }

    if (url.pathname.startsWith('/f/')) {
      const ad = decodeURIComponent(url.pathname.slice(3));
      if (!/^[a-z0-9-]+\.(webp|jpg|png)$/.test(ad)) return new Response('Bulunamadı', { status: 404 });
      const nesne = await env.FOTO.get(ad);
      if (!nesne) return new Response('Bulunamadı', { status: 404 });
      const basliklar = new Headers();
      nesne.writeHttpMetadata(basliklar);
      basliklar.set('etag', nesne.httpEtag);
      basliklar.set('Cache-Control', 'public, max-age=31536000, immutable');
      basliklar.set('Access-Control-Allow-Origin', '*'); // Hippos mevcut fotoğrafın arka planını silebilsin
      return new Response(nesne.body, { headers: basliklar });
    }

    return env.ASSETS.fetch(request);
  },
};
