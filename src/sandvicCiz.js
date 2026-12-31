// Yandan kesit sandviçi tek tuvale çizer. Katların yeri sandvicDiz'den gelir; düşme, kalkma, kayma ve küçülme
// hareketleri burada hesaplanır. Yalnız hareket varken çizer, durunca hiç iş yapmaz.
import { SAHNE_G } from './sandvic';

const TABAN = 10; // sandviçin altının sahne tabanına uzaklığı (px)
const PAY = 32; // kat görselinin çevresinde gölge için bırakılan pay (görsel pikseli)

// CSS cubic-bezier karşılığı
export function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let a = 0; let b = 1; let t = x;
    for (let i = 0; i < 22; i += 1) { if (f(x1, x2, t) < x) a = t; else b = t; t = (a + b) / 2; }
    return f(y1, y2, t);
  };
}
const DUS = { ms: 500, e: bezier(0.3, 1.25, 0.55, 1), y: 460 };
const KALK = { ms: 360, e: bezier(0.42, 0, 1, 1), y: 360 };
const KAY = { ms: 450, e: bezier(0.3, 1.3, 0.5, 1) };
const KAPAN = { ms: 500, e: bezier(0.55, 0, 0.3, 1.25) };
const OLCEK = { ms: 450, e: bezier(0.2, 0.8, 0.2, 1) };

const deger = (g, t) => (g.ms ? g.a + (g.b - g.a) * g.e(Math.min(1, (t - g.t0) / g.ms)) : g.b);
const bitti = (g, t) => !g.ms || t - g.t0 >= g.ms;

const gorseller = new Map(); // src → Image
function gorselAl(src, hazir) {
  let im = gorseller.get(src);
  if (!im) {
    im = new Image();
    im.decoding = 'async';
    im.src = src;
    im.onerror = () => gorseller.delete(src); // sonraki seçimde yeniden denensin
    gorseller.set(src, im);
  }
  if (!im.complete) im.addEventListener('load', hazir, { once: true });
  return im.complete && im.naturalWidth ? im : null;
}

export function cizerYap(tuval) {
  const ctx = tuval.getContext('2d');
  const hareketsiz = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let w = 0; let h = 0; let dpr = 1;
  let olcek = null; // { a, b, t0, ms, e }
  let parcalar = new Map(); // key → { k, alt, dus, src }
  let gidenler = [];
  let pullar = new Map(); // o anki ölçekte gölgeli küçük kopyalar: src → canvas
  let pulOlcek = 0;
  let kare = 0;
  let durdu = false;

  const iste = () => { if (!kare && !durdu) kare = requestAnimationFrame(ciz); };

  // Gölge bir kez çizilir, sonra hazır kopya kullanılır
  function pul(k) {
    const anahtar = `${k.src}|${k.w}`;
    const var_ = pullar.get(anahtar);
    if (var_) return var_;
    const im = gorselAl(k.src, iste);
    if (!im) return null;
    const s = pulOlcek;
    const c = document.createElement('canvas');
    c.width = Math.ceil((k.w + PAY * 2) * s);
    c.height = Math.ceil((k.h + PAY * 2) * s);
    const x = c.getContext('2d', { willReadFrequently: true }); // ekran belleği değil, normal bellek
    x.imageSmoothingQuality = 'high';
    const ek = k.key.startsWith('ekmek');
    x.shadowColor = ek ? 'rgba(40, 22, 10, .24)' : 'rgba(40, 22, 10, .22)';
    x.shadowOffsetX = 4 * s;
    x.shadowOffsetY = (ek ? 9 : 8) * s;
    x.shadowBlur = (ek ? 14 : 12) * s;
    x.drawImage(im, PAY * s, PAY * s, k.w * s, k.h * s);
    pullar.set(anahtar, c);
    return c;
  }

  function ciz(t) {
    kare = 0;
    if (durdu || !olcek) return;
    let suruyor = !bitti(olcek, t);
    const s = deger(olcek, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tuval.width, tuval.height);
    ctx.imageSmoothingQuality = 'high';
    gidenler = gidenler.filter((g) => t - g.t0 < KALK.ms);
    const hepsi = [...parcalar.values(), ...gidenler].sort((a, b) => a.k.z - b.k.z);
    hepsi.forEach((p) => {
      // İlk malzeme düşene kadar alt ekmeğin dolu hali çizilir: içi boş (yalnız kabuk) hali bir an beyaz görünmesin
      const bekle = p.eskiK && t < p.eskiBit;
      if (bekle) suruyor = true;
      const k = bekle ? p.eskiK : p.k;
      const resim = pul(k);
      if (!resim) return; // yüklenince yeniden çizilir, düşme o zaman başlar
      let kalk = 0; let opak = 1;
      if (p.t0 != null) {
        const o = KALK.e(Math.min(1, (t - p.t0) / KALK.ms));
        kalk = KALK.y * o; opak = 1 - o; suruyor = true;
      } else if (p.dus) {
        if (p.dus === true) p.dus = t;
        const o = Math.max(0, t - p.dus) / DUS.ms;
        if (o >= 1) p.dus = null;
        else { kalk = DUS.y * (1 - DUS.e(o)); opak = Math.max(0, Math.min(1, DUS.e(o / 0.35))); suruyor = true; }
      }
      if (!bitti(p.alt, t)) suruyor = true;
      const y = h - TABAN - (deger(p.alt, t) + kalk + k.h + PAY) * s;
      const en = (k.w + PAY * 2) * s;
      const boy = (k.h + PAY * 2) * s;
      if (y + boy < 0) return;
      const orta = w / 2 + (k.x + k.w / 2 - SAHNE_G / 2) * s;
      ctx.globalAlpha = opak;
      if (bitti(olcek, t) && s * dpr === pulOlcek) {
        // Ölçek oturduysa kopya bire bir, tam piksele basılır: ikinci kez küçültülüp yumuşamasın
        ctx.setTransform(k.ayna ? -1 : 1, 0, 0, 1, Math.round((orta - en / 2) * dpr) + (k.ayna ? resim.width : 0), Math.round(y * dpr));
        ctx.drawImage(resim, 0, 0);
        return;
      }
      ctx.setTransform(k.ayna ? -dpr : dpr, 0, 0, dpr, orta * dpr, y * dpr);
      ctx.drawImage(resim, -en / 2, 0, en, boy);
    });
    ctx.globalAlpha = 1;
    if (suruyor) iste();
  }

  return {
    ayarla(yeni) {
      const t = performance.now();
      const d = Math.min(2, window.devicePixelRatio || 1); // kat fotoğrafları zaten bu kadar ayrıntılı; 3 kat çizmek yalnız kastırıyordu
      if (yeni.w !== w || yeni.h !== h || d !== dpr) {
        w = yeni.w; h = yeni.h; dpr = d;
        tuval.width = Math.round(w * dpr);
        tuval.height = Math.round(h * dpr);
      }
      if (!olcek || hareketsiz) olcek = { b: yeni.olcek };
      else if (olcek.b !== yeni.olcek) olcek = { a: deger(olcek, t), b: yeni.olcek, t0: t, ...OLCEK };
      const po = Math.min(1, yeni.olcek * dpr);
      // Sandviç büyüdükçe ölçek biraz küçülür: hazır gölgeli kopyalar küçültülerek kullanılır. Her malzemede bütün katları
      // gölgesiyle baştan çizmek zayıf telefonu 0,3-0,4 sn donduruyordu (Hasret, 31 Aralık)
      if (po > pulOlcek || po < pulOlcek * 0.5) { pulOlcek = po; pullar = new Map(); }
      const kayma = yeni.kapali ? KAPAN : KAY;
      const eski = parcalar;
      const eskiSayi = eski.size;
      parcalar = new Map();
      yeni.katlar.forEach((k) => {
        const e = eski.get(k.key);
        eski.delete(k.key);
        if (!e) { parcalar.set(k.key, { k, alt: { b: k.alt }, dus: !hareketsiz }); return; }
        const alt = e.alt.b === k.alt ? e.alt : hareketsiz ? { b: k.alt } : { a: deger(e.alt, t), b: k.alt, t0: t, ...kayma };
        const degisti = e.k.src !== k.src && !hareketsiz && yeni.katlar.length > eskiSayi;
        parcalar.set(k.key, { ...e, k, alt, ...(degisti ? { eskiK: e.k, eskiBit: t + DUS.ms * 0.8 } : {}) });
      });
      // Çıkarılanlar yukarı kalkıp kaybolur
      if (!hareketsiz) eski.forEach((e) => gidenler.push({ k: e.k, alt: { b: deger(e.alt, t) }, t0: t }));
      iste();
    },
    dur() { durdu = true; if (kare) cancelAnimationFrame(kare); },
  };
}
