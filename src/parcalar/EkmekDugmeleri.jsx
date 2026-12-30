import { useEffect, useState } from 'react';
import { ekmekEngelli, ekmekStok, tukendiKalan } from '../mantik';
import EkmekNotu, { kalanDk } from './EkmekNotu';

// Kendi Sandviçini Yap: ekmek kartları yerine dört doğrudan ekmek düğmesi; büyükler solda, küçükler sağda birlikte.
// Ekmeğin görüntüsü zaten üstteki sandviçte. Tükenen ekmek seçilemez; kasada süre verildiyse "x dk sonra sıcak" uyarısı çıkar.
const turOf = (k) => k.tur || (/kepek|tah[ıi]l|domates/i.test(`${k.kod} ${k.ad} ${k.kisa}`) ? 'kepek' : 'beyaz');
// Gramajlar (Hasret, 21 Aralık): büyük beyaz 160 g, domatesli fesleğenli 130 g, küçükler 95 g
export const ekmekGram = (k) => (k.boy === 'buyuk' ? (turOf(k) === 'kepek' ? 130 : 160) : 95);
// "Domatesli Fesleğenli" → iki satır: son kelime alta iner, dört kartta satırlar aynı hizada durur
export const ikiSatir = (ad) => { const p = String(ad || '').trim().split(/\s+/); const son = p.pop(); return [p.join(' '), son]; };

// fotosuz (tezgah tableti): ekmek fotoğrafları yok, dört ekmek üstte ince bir şerit; fiyat verilirse kartta yazar
export default function EkmekDugmeleri({ kartlar, secili, sec, dolu, fotosuz = false, fiyat = null }) {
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

  return (
    <div className={`ekmek-secim2 ${fotosuz ? 'fotosuz' : ''}`}>
      <div className="ekmek-4" role="radiogroup" aria-label="Ekmek">
        {gruplar.map((g) => (
          <div className="ekmek-4-grup" key={g[0].boy}>
            {g.map((k) => {
              const engel = ekmekEngelli(k);
              const on = !engel && secili === k.kod;
              const kalan = tukendiKalan(k);
              const [ust, alt] = ikiSatir(k.kisa || k.ad);
              return (
                <button
                  type="button" key={k.kod} role="radio" aria-checked={on} aria-disabled={engel}
                  aria-label={`${k.ad}, ${ekmekGram(k)} gram${kalan != null ? `, ${kalanDk(kalan)} dakika sonra fırından çıkıyor` : engel ? ', tükendi' : ''}`}
                  className={`${on ? 'on' : ''} ${engel ? 'tukendi' : ''}`}
                  data-tk={`${k.ekmekKey}|${k.boy}`}
                  onClick={() => (engel ? setUyari(k.kod) : on ? null : sec(k))}
                >
                  {!fotosuz && <><i className="ekmek-4-zemin z1" /><i className="ekmek-4-zemin z2" /><i className="ekmek-4-zemin z3" />
                  <span className="ekmek-yarim" aria-hidden="true"><img src={`/ekmek/${k.kod}.webp?v=2`} alt="" draggable="false" /></span></>}
                  <span className="ekmek-4-alt">
                  <span className="ekmek-4-ad">{ust && <>{ust}<br /></>}{alt}</span>
                  {fiyat ? <small><b className="ekmek-4-fiyat">{fiyat(k)}</b> · {ekmekGram(k)} g</small> : <small>{ekmekGram(k)} gram</small>}
                  {kalan != null ? <b className="sure">{kalanDk(kalan)} dk'ya sıcak</b>
                    : engel ? <b>Tükendi</b>
                      : ekmekStok(k) != null && <i className="son-adet">Son {ekmekStok(k)} adet</i>}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <EkmekNotu secili={kart} tukenen={uyariKart} dolu={dolu} />
    </div>
  );
}
