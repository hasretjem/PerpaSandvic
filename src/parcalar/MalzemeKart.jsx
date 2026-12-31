import { memo } from 'react';
import { TL, tukendiMi } from '../mantik';
import { Gorsel, Ikon } from './parcalar';

// memo: yalnız dokunulan kart yeniden çizilir (degis sabit verilirse, bkz. sabit.js)
// Yuvarlak fotoğraflı malzeme: dokununca eklenir, sağ üstte adet, sol üstte eksi.
// Kendi sandviçini yap ve sandviçlerdeki "Ekstra malzeme" penceresi aynı kartı kullanır.
const MalzemeKart = memo(function MalzemeKart({ m, adet: a, fiyat, degis, sira = 0, tk: tkAnahtar, arti = '+' }) {
  // Tükenen malzeme yerinde kalır; gri, "Tükendi" yazar, eklenemez
  const tk = tukendiMi(m);
  return (
    <div className={`malzeme ${a ? 'secili' : ''} ${tk ? 'tukendi' : ''}`} style={{ '--sira': sira }} data-tk={tkAnahtar}>
      <button type="button" className="malzeme-dugme" onClick={() => { if (!tk) degis(m.key, 1); }} aria-label={`${m.ad} ${tk ? 'tükendi' : 'ekle'}`} disabled={tk}>
        <Gorsel src={m.foto} ad={m.ad} yuvarlak dekupe={m.dekupe} zemin={m.dekupe ? m.zemin : undefined} />
        <span className="malzeme-isim">{m.ad}</span>
        <span className="malzeme-fiyat">{tk ? 'Tükendi' : `${arti}${TL(fiyat)}`}</span>
      </button>
      {a > 0 && (
        <>
          <span className="malzeme-rozet" key={a}>{a}</span>
          <button type="button" className="malzeme-eksi" onClick={() => degis(m.key, -1)} aria-label={`${m.ad} azalt`}><Ikon ad="eksi" boyut={16} renk="#fff" kalinlik={3} /></button>
        </>
      )}
    </div>
  );
});
export default MalzemeKart;
