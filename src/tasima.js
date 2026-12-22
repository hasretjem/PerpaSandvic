// Eski adres (workers.dev) → perpasandvic.com geçişi (22 Aralık 2026).
// Bazı operatörler workers.dev'i açmıyor. Eski linke giren müşteri yeni adrese geçer;
// telefonunda kayıtlı bilgileri adresin # kısmında taşınır (# kısmı sunucuya gitmez).
import { gecmisOku, musteriOku, sepetOku, sepetYaz, musteriYaz, gecmisYaz } from './depo';

export const YENI = 'https://perpasandvic.com';
const ESKILER = ['perpasandvic.hasretcem23.workers.dev', 'www.perpasandvic.com']; // deneme (önizleme) adresleri yönlenmez
const BAYRAK = 'perpa_tasindi';
const EN_UZUN = 60000; // çok uzun adresi bazı telefonlar açmaz

const paketle = (v) => btoa(unescape(encodeURIComponent(JSON.stringify(v))))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ac = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));

const nesne = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const kalemler = (l) => (Array.isArray(l) ? l.filter((k) => nesne(k) && typeof k.ad === 'string') : []);

export function tasimaHash(yol, veri) {
  let gecmis = veri.gecmis;
  for (;;) {
    const p = `#tasi=${paketle({ yol, sepet: veri.sepet, musteri: veri.musteri, gecmis })}`;
    if (p.length <= EN_UZUN) return p;
    if (!gecmis.length) return `#${yol}`;
    gecmis = gecmis.slice(0, Math.floor(gecmis.length / 2)); // en yeni siparişler kalır
  }
}

export function tasimaCoz(hash) {
  if (!hash.startsWith('#tasi=')) return null;
  try {
    const v = ac(hash.slice(6));
    return {
      yol: typeof v.yol === 'string' && v.yol.startsWith('/') ? v.yol : '/',
      sepet: kalemler(v.sepet),
      musteri: nesne(v.musteri) ? v.musteri : null,
      gecmis: (Array.isArray(v.gecmis) ? v.gecmis : []).filter((g) => nesne(g) && g.id && Array.isArray(g.sepet)),
    };
  } catch {
    return { yol: '/', sepet: [], musteri: null, gecmis: [] };
  }
}

// Yeni adreste: gelen bilgileri bir kez yaz. Müşterinin yeni adreste girdiği bilgilerin üstüne yazma.
export function tasinaniAl() {
  const v = tasimaCoz(location.hash);
  if (!v) return;
  history.replaceState(null, '', `#${v.yol}`);
  try {
    if (localStorage.getItem(BAYRAK)) return;
    if (!sepetOku().length && v.sepet.length) sepetYaz(v.sepet);
    const m = musteriOku();
    if (!m.ad && !m.telefon && v.musteri) musteriYaz({ ...m, ...v.musteri });
    const var_ = gecmisOku();
    if (v.gecmis.length) gecmisYaz([...var_, ...v.gecmis.filter((g) => !var_.some((x) => x.id === g.id))].slice(0, 30));
    localStorage.setItem(BAYRAK, '1');
  } catch { /* özel mod */ }
}

// Eski adreste: yeni adres bu telefondan açılıyorsa oraya geç; açılmıyorsa eski site çalışmaya devam eder.
export async function yeniAdreseGec() {
  if (!ESKILER.includes(location.hostname)) return false;
  try {
    const r = await fetch(`${YENI}/api/saglik`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    if (!r.ok || !(await r.json()).perpa) return false;
  } catch {
    return false;
  }
  const yol = location.hash.startsWith('#/') ? location.hash.slice(1) : '/';
  const veri = { sepet: sepetOku(), musteri: musteriOku(), gecmis: gecmisOku() };
  const bos = !veri.sepet.length && !veri.gecmis.length && !veri.musteri.ad && !veri.musteri.telefon;
  location.replace(`${YENI}/${bos ? `#${yol}` : tasimaHash(yol, veri)}`);
  return true;
}
