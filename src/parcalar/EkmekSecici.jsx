import { useEffect, useRef, useState } from 'react';
import { ekmekEngelli, ekmekStok, kalanYazi, tukendiKalan, tukendiMi } from '../mantik';
import { Gorsel, Ikon } from './parcalar';
import { ekmekGram, ikiSatir } from './EkmekDugmeleri';

// Zemini silinmiş dik ekmekler (gölgesi fotoğrafın kendi gölgesi; dördü aynı ölçekte: küçükler büyüklerin 2/3'ü).
// Hippos'ta 27 Aralık'ta yüklenen fotoğrafların (my5tk…) aynı ekmekleri. Hippos'tan yeni fotoğraf yüklenirse o görünür.
const DIK = ['buyuk-beyaz', 'buyuk-kepek', 'normal-beyaz', 'normal-kepek'];
const dikFoto = (k) => (DIK.includes(k.kod) && (!k.foto || /\/my5tk/.test(k.foto)) ? `/ekmek/${k.kod}.webp?v=1` : null);

// Ekmek kartları (sandviç sayfası + Kendi Sandviçini Yap). Tükenen ekmek seçilemez. Kasada süre verildiyse
// "9:32 sonra sıcak 🙂" geri sayımı görünür; o ekmek seçilebilir, sipariş ekmek fırından çıkınca gönderilir.
// Süreli tükendi varken sayfa saniyede bir yenilenir (geri sayım + süre dolunca ekmek seçilebilir olur)
export function useEkmekSayaci(kartlar) {
  const sayac = kartlar.some((k) => tukendiKalan(k) != null);
  const [, setTik] = useState(0);
  useEffect(() => {
    if (!sayac) return undefined;
    const t = setInterval(() => setTik((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [sayac]);
}

export default function EkmekSecici({ kartlar, secili, sec, fiyat, dolu }) {
  const [uyari, setUyari] = useState(null);
  useEffect(() => {
    if (!uyari) return undefined;
    const t = setTimeout(() => setUyari(null), 6000);
    return () => clearTimeout(t);
  }, [uyari]);
  const uyariKart = kartlar.find((k) => k.kod === uyari && ekmekEngelli(k));
  const secKart = kartlar.find((k) => k.kod === secili);
  const secKalan = secKart ? tukendiKalan(secKart) : null;
  // Açıklama kartların altında çıkar: alttaki sepet çubuğunun arkasında kalmasın diye sayfa kendiliğinden ona kayar
  const not = useRef(null);
  const notVar = secKalan != null ? `f${secili}` : uyariKart ? `u${uyari}` : dolu ? `d${secili}` : '';
  useEffect(() => { if (notVar) not.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [notVar]);
  return (
    <>
      <div className={"ekmek-kartlari tasan"} role="radiogroup" aria-label="Ekmek">
        {kartlar.map((k) => {
          const kalan = tukendiKalan(k);
          const engel = ekmekEngelli(k);
          const tk = tukendiMi(k) || engel;
          const son = tk ? null : ekmekStok(k);
          const dik = dikFoto(k);
          const [ust, alt] = ikiSatir(k.kisa);
          const on = !engel && secili === k.kod;
          return (
            <button
              type="button" key={k.kod} role="radio" aria-checked={on} aria-disabled={engel}
              className={`ekmek-kart ${on ? 'on' : ''} ${engel ? 'tukendi' : ''} ${kalan != null ? 'firinda' : ''}`}
              onClick={() => (engel ? setUyari(k.kod) : sec(k))}
              aria-label={tk ? `${k.ad}, ${kalan != null ? `${kalanYazi(kalan)} dakika sonra fırından çıkıyor` : 'tükendi'}` : `${k.ad}${son != null ? `, son ${son} adet` : ''}${fiyat ? `, ${fiyat(k)}` : ''}, ${ekmekGram(k)} gram`}
            >
              <i className="ekmek-zemin" />
              <span className={`ekmek-kart-foto ${dik ? '' : 'duz'}`}>
                {dik ? <img className="ekmek-dik" src={dik} alt="" draggable="false" />
                  : k.foto ? <Gorsel src={k.foto} ad={k.ad} className="dekupe" /> : <Ikon ad="sandvic" boyut={30} renk="#B4693A" kalinlik={1.6} />}
                {tk && (kalan != null
                  ? <span className="ekmek-tk sure"><small>Fırında 🙂</small><b>{kalanYazi(kalan)} dk</b></span>
                  : <span className="ekmek-tk">Tükendi</span>)}
                {son != null && <span className="ekmek-son"><i className="son-adet">Son {son} adet</i></span>}
              </span>
              <span className="ekmek-kart-ad">{ust && <>{ust}<br /></>}{alt}</span>
              {fiyat && <b>{fiyat(k)}</b>}
              <small className="ekmek-gram">{ekmekGram(k)} gram</small>
            </button>
          );
        })}
      </div>
      {secKalan != null ? (
        <p className="ekmek-uyari" role="status" ref={not}>
          {secKart.kisa} <b>{kalanYazi(secKalan)}</b> dk sonra sıcak sıcak çıkıyor 🙂 Siparişin ekmek fırından çıkınca hazırlanıp gönderilir.
        </p>
      ) : dolu && secKart ? (
        <p className="ekmek-uyari tk" role="status" ref={not}>Kalan son {secKart.kisa} ekmek zaten sepetinde 🙂 Bir tane daha için diğer ekmeklerden seçebilirsin.</p>
      ) : uyariKart && (
        <p className="ekmek-uyari tk" role="status" ref={not}>{uyariKart.kisa} şu an tükendi, diğer ekmeklerden seçebilirsin.</p>
      )}
    </>
  );
}
