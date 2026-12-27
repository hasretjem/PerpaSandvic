import { forwardRef } from 'react';
import { tukendiKalan } from '../mantik';

// Fırındaki ekmek için kalan süre tam dakika olarak yazılır (saniye saymaz)
export const kalanDk = (ms) => Math.max(1, Math.ceil((ms || 0) / 60000));

// Ekmeklerin altındaki tek satır koyu şerit; ana sayfadaki "Şu an kapalıyız" şeridiyle aynı tasarım.
// secili: seçilen ekmek kartı, tukenen: tükendiği halde dokunulan ekmek, dolu: kalan son ekmek zaten sepette
const EkmekNotu = forwardRef(function EkmekNotu({ secili, tukenen, dolu }, ref) {
  const kalan = secili ? tukendiKalan(secili) : null;
  if (kalan != null) {
    return (
      <p className="kapali-serit ekmek-notu" role="status" ref={ref}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        <span>Ekmek çıkınca hazırlıyoruz</span><b>{kalanDk(kalan)} dk</b>
      </p>
    );
  }
  const kart = dolu ? secili : tukenen;
  if (!kart) return null;
  return (
    <p className={`kapali-serit ekmek-notu ${`${kart.kisa}`.length > 13 ? 'uzun-ad' : ''}`} role="status" ref={ref}>
      <span>{dolu ? `Son ${kart.kisa} sepetinde` : `${kart.kisa} tükendi`}</span><b>Başka <i>ekmek </i>seçin</b>
    </p>
  );
});
export default EkmekNotu;
