// Bilgisayar görünümü: 1000 px ve üstü. Altında (telefon, dik tablet) site her zamanki gibi çalışır.
// Sınır stil-genis.css'teki @media ile aynı olmalı.
import { useEffect, useState } from 'react';

const SORGU = '(min-width: 1000px)';

export function useGenis() {
  const [genis, setGenis] = useState(() => window.matchMedia?.(SORGU).matches || false);
  useEffect(() => {
    const m = window.matchMedia?.(SORGU);
    if (!m) return undefined;
    const f = () => setGenis(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return genis;
}

// Ana sayfadaki iki büyük kart: sabah Kahvaltı + Sandviç, sonra Sıcak Yemekler + Sandviç.
// Sabahın bitişi Hippos › Site ayarları'ndaki "öne çıkan kategori" saatinden gelir; yemekler henüz
// hazır değilse Kahvaltı büyük kalır. Dönen: { buyukler: [kat, kat], kucukler: [kat…] }
const KUCUK_SIRA = ['kahvalti', 'sicak', 'sahanda', 'salata', 'icecek'];
export function kartDizilimi(kategoriler, oneCikan, sicakHazir) {
  const bul = (key) => kategoriler.find((k) => k.key === key);
  const sol = oneCikan === 'kahvalti' || !sicakHazir ? ['kahvalti', 'sicak'] : ['sicak', 'kahvalti'];
  const buyukler = [...new Set([bul(sol[0]) || bul(sol[1]), bul('sandvic')].filter(Boolean))];
  kategoriler.forEach((k) => { if (buyukler.length < 2 && !buyukler.includes(k)) buyukler.push(k); });
  const sira = (k) => { const i = KUCUK_SIRA.indexOf(k.key); return i < 0 ? 3.5 : i; };
  const kucukler = kategoriler.filter((k) => !buyukler.includes(k)).sort((a, b) => sira(a) - sira(b));
  return { buyukler, kucukler };
}
