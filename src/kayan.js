// Kaydırmaya bağlı CSS animasyonu: telefon kendisi yürütür (120 Hz), JavaScript çalışmaz.
// Desteklemeyen tarayıcıda ya da hareket azaltılmışsa sayfa --p'yi (0 → 1) kaydırma olayında kendisi verir.
export const KAYAN_CSS = typeof CSS !== 'undefined'
  && !!CSS.supports?.('animation-timeline: scroll()') && !!CSS.supports?.('animation-range: 0px 100px') && !!CSS.supports?.('timeline-scope: --a')
  && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
