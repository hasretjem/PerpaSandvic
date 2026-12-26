import { useEffect, useRef } from 'react';
import { fotoYolu } from './parcalar';

// Bilgisayar ana sayfasındaki kategori kartının videosu: oynar, dolu tabakta birkaç saniye durur, baştan alır.
// Hippos › Kendi Yap Kartları'ndaki video kullanılır. Aşağıdaki videolar kart için daha erken biter: sonradan gelen
// ekmek sepeti ve şişeler kart başlığının altına giriyor. Hippos'tan yeni video yüklenirse kendi süresiyle oynar.
const KART_ICIN = {
  '/video/sandvic-yap.mp4': { video: '/video/sandvic-genis.mp4', bas: 0, bit: null }, // aynı video, zemini kart gibi bembeyaz
  '/f/mxmeoqve-e5227e9c.mp4': { bas: 0.9, bit: 3 },
  '/f/mxwjx7i7-0ef9750e.mp4': { bas: 0.9, bit: 4.15 },
};
const BEKLE = 4500;
export const VIDEO_VARSAYILAN = { sandvic: { video: '/video/sandvic-yap.mp4', bas: 1, bit: 7.6 } };

export function KartVideo({ ayar, className = '' }) {
  const v = useRef(null);
  const a = { ...ayar, ...(KART_ICIN[ayar.video] || {}) };
  const bas = Math.max(0, Number(a.bas) || 0);
  const bit = Number(a.bit) > bas ? Number(a.bit) : null;

  useEffect(() => {
    const el = v.current;
    if (!el) return undefined;
    const az = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let bekle = null;
    let kare = null;
    let gorunur = false;
    const son = () => bit ?? Math.max(0, (el.duration || 0) - 0.05);
    const dur = () => { clearTimeout(bekle); cancelAnimationFrame(kare); bekle = null; el.pause(); };
    const sonKare = () => { dur(); if (el.readyState > 0) el.currentTime = son(); };
    const izle = () => {
      if (el.currentTime >= son() - 0.03) { sonKare(); bekle = setTimeout(oynat, BEKLE); return; }
      kare = requestAnimationFrame(izle);
    };
    function oynat() {
      dur();
      if (!gorunur || document.visibilityState !== 'visible') return;
      if (az?.matches) { sonKare(); return; }
      el.currentTime = bas;
      const p = el.play();
      if (p?.then) p.then(() => { kare = requestAnimationFrame(izle); }, (e) => { if (e?.name !== 'AbortError') sonKare(); });
    }
    const io = new IntersectionObserver(([g]) => {
      gorunur = g.isIntersecting;
      if (gorunur) { if (el.readyState > 0) oynat(); } else dur();
    }, { threshold: 0.3 });
    io.observe(el);
    el.addEventListener('loadedmetadata', oynat);
    document.addEventListener('visibilitychange', oynat);
    az?.addEventListener?.('change', oynat);
    return () => {
      dur();
      io.disconnect();
      el.removeEventListener('loadedmetadata', oynat);
      document.removeEventListener('visibilitychange', oynat);
      az?.removeEventListener?.('change', oynat);
    };
  }, [a.video, bas, bit]);

  return <video ref={v} className={`mk-video ${className}`} src={fotoYolu(a.video)} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true" tabIndex={-1} />;
}
