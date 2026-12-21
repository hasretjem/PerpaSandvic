import { useEffect, useState } from 'react';
import { ekmekEngelli, kalanYazi, tukendiKalan } from '../mantik';

// Kendi Sandviçini Yap: ekmek kartları yerine iki küçük seçim (boy + tür). Ekmeğin kendisi zaten üstteki sandviçte görünür.
// Tükenen ekmek seçilemez; kasada süre verildiyse "x dk sonra sıcak" uyarısı aynen çıkar (EkmekSecici ile aynı kurallar).
const turOf = (k) => k.tur || (/kepek|tah[ıi]l|domates/i.test(`${k.kod} ${k.ad} ${k.kisa}`) ? 'kepek' : 'beyaz');
const BOYLAR = [['buyuk', 'Büyük'], ['normal', 'Küçük']];
const TURLER = [['beyaz', 'Beyaz'], ['kepek', 'Tam tahıllı']];

export default function EkmekDugmeleri({ kartlar, secili, sec }) {
  const [uyari, setUyari] = useState(null);
  useEffect(() => {
    if (!uyari) return undefined;
    const t = setTimeout(() => setUyari(null), 6000);
    return () => clearTimeout(t);
  }, [uyari]);
  const kart = kartlar.find((k) => k.kod === secili) || null;
  const boy = kart?.boy || 'buyuk';
  const tur = kart ? turOf(kart) : 'beyaz';
  const bul = (b, t) => kartlar.find((k) => k.boy === b && turOf(k) === t);
  const musait = (k) => k && !ekmekEngelli(k);

  // Boy değişince aynı tür, o tükendiyse diğer tür; tür değişince aynı boy, o tükendiyse diğer boy
  const boyHedef = (b) => [bul(b, tur), bul(b, tur === 'beyaz' ? 'kepek' : 'beyaz')].find(musait);
  const turHedef = (t) => [bul(boy, t), bul(boy === 'buyuk' ? 'normal' : 'buyuk', t)].find(musait);
  const varMi = (b, t) => (b ? kartlar.some((k) => k.boy === b) : kartlar.some((k) => turOf(k) === t));

  function dokun(hedef, yedekKod) {
    if (hedef) sec(hedef);
    else setUyari(yedekKod);
  }

  const secKalan = kart ? tukendiKalan(kart) : null;
  return (
    <div className="ekmek-dugmeleri">
      <div className="ekmek-satir">
        <div className="segment" role="radiogroup" aria-label="Ekmek boyu">
          {BOYLAR.filter(([b]) => varMi(b)).map(([b, ad]) => {
            const h = boyHedef(b);
            const on = boy === b;
            return (
              <button type="button" key={b} role="radio" aria-checked={on} className={`${on ? 'on' : ''} ${h ? '' : 'tukendi'}`}
                onClick={() => (on ? null : dokun(h, `boy:${b}`))}>
                {ad}{!h && <small>Tükendi</small>}
              </button>
            );
          })}
        </div>
        <div className="segment" role="radiogroup" aria-label="Ekmek türü">
          {TURLER.filter(([t]) => varMi(null, t)).map(([t, ad]) => {
            const h = turHedef(t);
            const on = tur === t;
            return (
              <button type="button" key={t} role="radio" aria-checked={on} className={`${on ? 'on' : ''} ${h ? '' : 'tukendi'}`}
                onClick={() => (on ? null : dokun(h, `tur:${t}`))}>
                {ad}{!h && <small>Tükendi</small>}
              </button>
            );
          })}
        </div>
      </div>
      {secKalan != null ? (
        <p className="ekmek-uyari" role="status">
          {kart.kisa} <b>{kalanYazi(secKalan)}</b> dk sonra sıcak sıcak çıkıyor 🙂 Siparişin ekmek fırından çıkınca hazırlanıp gönderilir.
        </p>
      ) : uyari && (
        <p className="ekmek-uyari tk" role="status">Bu ekmek şu an tükendi, diğer ekmeklerden seçebilirsin.</p>
      )}
    </div>
  );
}
