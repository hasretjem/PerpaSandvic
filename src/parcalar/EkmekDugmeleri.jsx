import { useEffect, useState } from 'react';
import { ekmekEngelli, ekmekStok, kalanYazi, tukendiKalan } from '../mantik';

// Kendi Sandviçini Yap: ekmek kartları yerine dört doğrudan ekmek düğmesi; büyükler solda, küçükler sağda birlikte.
// Ekmeğin görüntüsü zaten üstteki sandviçte. Tükenen ekmek seçilemez; kasada süre verildiyse "x dk sonra sıcak" uyarısı çıkar.
const turOf = (k) => k.tur || (/kepek|tah[ıi]l|domates/i.test(`${k.kod} ${k.ad} ${k.kisa}`) ? 'kepek' : 'beyaz');
// Gramajlar (Hasret, 21 Aralık): büyük beyaz 160 g, domatesli fesleğenli 130 g, küçükler 95 g
export const ekmekGram = (k) => (k.boy === 'buyuk' ? (turOf(k) === 'kepek' ? 130 : 160) : 95);
const tamAd = (k) => String(k.ad || k.kisa || '').replace(/\s*Ekme[ğg]i\s*$/i, '');

export default function EkmekDugmeleri({ kartlar, secili, sec, dolu }) {
  const [uyari, setUyari] = useState(null);
  useEffect(() => {
    if (!uyari) return undefined;
    const t = setTimeout(() => setUyari(null), 6000);
    return () => clearTimeout(t);
  }, [uyari]);
  const kart = kartlar.find((k) => k.kod === secili) || null;
  const sirali = (b) => kartlar.filter((k) => k.boy === b).sort((x, y) => (turOf(x) === 'beyaz' ? -1 : 1) - (turOf(y) === 'beyaz' ? -1 : 1));
  const gruplar = [sirali('buyuk'), sirali('normal')].filter((g) => g.length);
  const uyariKart = kartlar.find((k) => k.kod === uyari);
  const secKalan = kart ? tukendiKalan(kart) : null;

  return (
    <div className="ekmek-secim2">
      <div className="ekmek-4" role="radiogroup" aria-label="Ekmek">
        {gruplar.map((g) => (
          <div className="ekmek-4-grup" key={g[0].boy}>
            {g.map((k) => {
              const engel = ekmekEngelli(k);
              const on = !engel && secili === k.kod;
              const kalan = tukendiKalan(k);
              return (
                <button
                  type="button" key={k.kod} role="radio" aria-checked={on} aria-disabled={engel}
                  className={`${on ? 'on' : ''} ${engel ? 'tukendi' : ''}`}
                  onClick={() => (engel ? setUyari(k.kod) : on ? null : sec(k))}
                >
                  <span className="ekmek-4-ad">{tamAd(k)}</span>
                  <small>({ekmekGram(k)} g)</small>
                  {kalan != null ? <b className="sure">{kalanYazi(kalan)} dk</b>
                    : engel ? <b>Tükendi</b>
                      : ekmekStok(k) != null && <i className="son-adet">Son {ekmekStok(k)} adet</i>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {secKalan != null ? (
        <p className="ekmek-uyari" role="status">
          {kart.kisa} <b>{kalanYazi(secKalan)}</b> dk sonra sıcak sıcak çıkıyor 🙂 Siparişin ekmek fırından çıkınca hazırlanıp gönderilir.
        </p>
      ) : dolu && kart ? (
        <p className="ekmek-uyari tk" role="status">Kalan son {kart.kisa} ekmek zaten sepetinde 🙂 Bir tane daha için diğer ekmeklerden seçebilirsin.</p>
      ) : uyariKart && (
        <p className="ekmek-uyari tk" role="status">{uyariKart.kisa} şu an tükendi, diğer ekmeklerden seçebilirsin.</p>
      )}
    </div>
  );
}
