// Sekme günlerce açık kalabiliyor: sayfaya geri dönülünce yeni sürüm yayınlanmışsa site kendini yeniler.
// Yalnız güvenli ekranlarda (ana sayfa, menü, eski siparişler) ve açık pencere / yazılan bir şey yokken; sepet telefonda kayıtlıdır.
import { useEffect, useRef } from 'react';

const DOSYA = /\/assets\/index-[\w-]+\.js/;
export const surumBul = (metin) => (String(metin || '').match(DOSYA) || [null])[0];
export const guvenliEkran = (ad) => ['ana', 'menu', 'gecmis'].includes(ad);
const ARALIK = 3 * 60 * 1000;

export function useGuncelle(ekran, mesgul) {
  const son = useRef({ ekran, mesgul });
  son.current = { ekran, mesgul };
  const yeni = useRef(null);
  const bakildi = useRef(Date.now());

  const dene = useRef(() => {
    const { ekran: e, mesgul: m } = son.current;
    if (!yeni.current || !guvenliEkran(e) || m) return;
    if (document.querySelector('.pencere-ort, .foto-buyuk') || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) return;
    try {
      // Aynı sürüm için bir kez: yenileme işe yaramazsa sonsuz döngü olmasın
      if (sessionStorage.getItem('perpa_guncel') === yeni.current) return;
      sessionStorage.setItem('perpa_guncel', yeni.current);
    } catch { return; }
    location.reload();
  });

  const bak = useRef(async () => {
    if (yeni.current) { dene.current(); return; }
    const simdiki = surumBul(document.querySelector('script[type="module"][src]')?.getAttribute('src'));
    if (!simdiki || document.visibilityState !== 'visible' || Date.now() - bakildi.current < ARALIK) return;
    bakildi.current = Date.now();
    try {
      const r = await fetch('/', { cache: 'no-store' });
      const s = r.ok ? surumBul(await r.text()) : null;
      if (s && s !== simdiki) { yeni.current = s; dene.current(); }
    } catch { /* bağlantı yok */ }
  });

  useEffect(() => {
    const f = () => bak.current();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  useEffect(() => { bak.current(); }, [ekran]);
}
