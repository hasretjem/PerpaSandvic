import { useLayoutEffect } from 'react';

// Ürün sayfası telefonda kaymadan tek ekrana sığsın (Hasret, 31 Aralık): içerik taşıyorsa önce ekmekler, sonra üstteki
// fotoğraf kısalır. Alt sınırlara inince hâlâ sığmıyorsa (çok küçük telefon + soru) sayfa kaydırılabilir kalır.
const EKMEK_EN_AZ = 108;
const FOTO_EN_AZ = 96;
export function useSigdir(ref, atla = false) {
  useLayoutEffect(() => {
    const s = ref.current;
    if (!s || atla) return undefined;
    const foto = s.querySelector('.urun-foto-alan');
    // offsetHeight: giriş animasyonundaki kaymalar ölçüyü bozmaz
    const tasma = () => [...s.children].filter((x) => getComputedStyle(x).position !== 'fixed').reduce((t, x) => t + x.offsetHeight, 0) - s.clientHeight;
    const olc = () => {
      s.style.removeProperty('--hs');
      foto.style.removeProperty('flex-basis');
      let t = tasma();
      const ekmek = s.querySelector('.tasan .ekmek-kart-foto:not(.duz)');
      if (t > 0 && ekmek) {
        s.style.setProperty('--hs', `${Math.max(EKMEK_EN_AZ, Math.floor(ekmek.offsetHeight - t))}px`);
        t = tasma();
      }
      if (t > 0) foto.style.flexBasis = `${Math.max(Math.min(FOTO_EN_AZ, foto.offsetHeight), Math.floor(foto.offsetHeight - t))}px`;
    };
    olc();
    window.addEventListener('resize', olc);
    return () => window.removeEventListener('resize', olc);
  });
}
