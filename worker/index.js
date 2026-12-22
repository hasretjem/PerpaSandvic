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
      const video = /^video\/(mp4|webm)$/.test(tur);
      if (!video && !/^image\/(webp|jpeg|png)$/.test(tur)) return json({ hata: 'Sadece webp/jpeg/png ya da mp4/webm video' }, 415);
      const govde = await request.arrayBuffer();
      const sinir = video ? 25 : 3;
      if (govde.byteLength > sinir * 1024 * 1024) return json({ hata: `Dosya çok büyük (en çok ${sinir} MB)` }, 413);
      const uzanti = tur.split('/')[1].replace('jpeg', 'jpg');
      const ad = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${uzanti}`;
      await env.FOTO.put(ad, govde, { httpMetadata: { contentType: tur, cacheControl: 'public, max-age=31536000, immutable' } });
      return json({ yol: `/f/${ad}` });
    }

    // Eski adres, müşteriyi göndermeden önce yeni adresin o telefondan açıldığını buradan yoklar
    if (url.pathname === '/api/saglik') return json({ perpa: true });

    if (url.pathname.startsWith('/f/')) {
      const ad = decodeURIComponent(url.pathname.slice(3));
      if (!/^[a-z0-9-]+\.(webp|jpg|png|mp4|webm)$/.test(ad)) return new Response('Bulunamadı', { status: 404 });
      // Video: iPhone Safari parça parça (Range) ister; R2 bunu doğrudan destekler
      const aralik = request.headers.get('range');
      const nesne = await env.FOTO.get(ad, aralik ? { range: request.headers } : undefined);
      if (!nesne) return new Response('Bulunamadı', { status: 404 });
      const basliklar = new Headers();
      nesne.writeHttpMetadata(basliklar);
      basliklar.set('etag', nesne.httpEtag);
      basliklar.set('Cache-Control', 'public, max-age=31536000, immutable');
      basliklar.set('Access-Control-Allow-Origin', '*'); // Hippos mevcut fotoğrafın arka planını silebilsin
      basliklar.set('Accept-Ranges', 'bytes');
      if (aralik && nesne.range) {
        const bas = nesne.range.offset ?? 0;
        const uzunluk = nesne.range.length ?? (nesne.size - bas);
        basliklar.set('Content-Range', `bytes ${bas}-${bas + uzunluk - 1}/${nesne.size}`);
        basliklar.set('Content-Length', String(uzunluk));
        return new Response(nesne.body, { status: 206, headers: basliklar });
      }
      return new Response(nesne.body, { headers: basliklar });
    }

    // Sitenin kendi videoları (/video/…): parça parça istek (Range) gelirse elle dilimle — iPhone için şart
    if (url.pathname.startsWith('/video/')) {
      const cevap = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
      const aralik = request.headers.get('range');
      if (cevap.status !== 200) return cevap;
      const basliklar = new Headers(cevap.headers);
      basliklar.set('Accept-Ranges', 'bytes');
      basliklar.set('Access-Control-Allow-Origin', '*');
      basliklar.set('Cache-Control', 'public, max-age=86400');
      const m = aralik && /bytes=(\d*)-(\d*)/.exec(aralik);
      if (!m) return new Response(cevap.body, { status: 200, headers: basliklar });
      const veri = await cevap.arrayBuffer();
      const boy = veri.byteLength;
      let bas = m[1] === '' ? boy - Number(m[2]) : Number(m[1]);
      let son = m[1] !== '' && m[2] !== '' ? Number(m[2]) : boy - 1;
      bas = Math.max(0, Math.min(bas, boy - 1));
      son = Math.max(bas, Math.min(son, boy - 1));
      basliklar.set('Content-Range', `bytes ${bas}-${son}/${boy}`);
      basliklar.set('Content-Length', String(son - bas + 1));
      return new Response(veri.slice(bas, son + 1), { status: 206, headers: basliklar });
    }

    return env.ASSETS.fetch(request);
  },
};
