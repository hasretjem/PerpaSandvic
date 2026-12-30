// Sayfa geçişleri adres çubuğundaki # ile yapılır: telefonun geri tuşu bir önceki ekrana döner.
// Açılır pencereler (not, büyük fotoğraf…) de geçmişe bir adım ekler: geri tuşu önce onları kapatır.
import { useEffect, useRef, useState } from 'react';

export function rotaCoz(hash) {
  const yol = (hash || '').replace(/^#/, '') || '/';
  const p = yol.split('/').filter(Boolean).map(decodeURIComponent);
  if (p.length === 0) return { ad: 'ana' };
  if (p[0] === 'menu') return { ad: 'menu', kat: p[1] || null, alt: p[2] || null };
  if (p[0] === 'urun') return { ad: 'urun', key: p[1], boy: p[2] === 'normal' || p[2] === 'buyuk' ? p[2] : null };
  if (p[0] === 'yap') return { ad: 'yap', boy: p[1] === 'kucuk' ? 'normal' : 'buyuk', duz: p[2] || null }; // duz: tablette düzenlenen sandviç
  if (p[0] === 'tabak') return { ad: 'tabak' };
  if (p[0] === 'salata') return { ad: 'salata', boy: p[1] === 'buyuk' ? 'buyuk' : 'kucuk' };
  if (p[0] === 'sepet') return { ad: 'sepet' };
  if (p[0] === 'tamam') return { ad: 'tamam', id: p[1] };
  if (p[0] === 'gecmis') return { ad: 'gecmis' };
  return { ad: 'ana' };
}

let icDerinlik = 0; // site içinde kaç ekran ilerlendi (geri tuşu siteden çıkmasın diye)

export function git(yol, { degistir = false } = {}) {
  const hedef = `#${yol}`;
  if (location.hash === hedef) return;
  if (degistir) {
    history.replaceState(null, '', hedef);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    icDerinlik += 1;
    location.hash = yol;
  }
}

export function geri() {
  if (icDerinlik > 0) {
    icDerinlik -= 1;
    history.back();
  } else git('/', { degistir: true });
}

// Tablet: yeni siparişte önceki müşterinin sayfalarına geri dönülmesin
export const gecmisiUnut = () => { icDerinlik = 0; };

export function useRota() {
  const [rota, setRota] = useState(() => rotaCoz(location.hash));
  useEffect(() => {
    const f = () => {
      setRota(rotaCoz(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return rota;
}

// Açık pencere geri tuşuyla kapanır.
export function useKatman(acik, kapat) {
  const kapatRef = useRef(kapat);
  kapatRef.current = kapat;
  const eklendi = useRef(false);
  useEffect(() => {
    if (!acik) {
      if (eklendi.current) {
        eklendi.current = false;
        history.back();
      }
      return undefined;
    }
    history.pushState({ katman: true }, '', location.href);
    eklendi.current = true;
    const f = () => {
      if (eklendi.current) {
        eklendi.current = false;
        kapatRef.current();
      }
    };
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, [acik]);
}
