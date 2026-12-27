import { useState } from 'react';
import { fotoYolu } from './parcalar';

// Bilgisayar ana sayfasının altındaki tek geniş banner. Duyurular sırayla sağdan kayarak gelir.
// Süreyi alttaki dolan çubuk tutar (CSS animasyonu bitince sıradakine geçer); fare üstündeyken ya da pencere açıkken çubuk durur.
export function MasaBanner({ bannerlar, dur }) {
  const [{ simdi, cikan }, setGecis] = useState({ simdi: null, cikan: null });
  if (!bannerlar.length) return null;
  const aktif = bannerlar.find((x) => x.tip === simdi) || bannerlar[0];
  const tek = bannerlar.length === 1;
  const gec = (tip) => { if (tip !== aktif.tip) setGecis({ simdi: tip, cikan: aktif.tip }); };
  const siradaki = () => gec(bannerlar[(bannerlar.indexOf(aktif) + 1) % bannerlar.length].tip);
  return (
    <section className={`msb ${dur ? 'dur' : ''}`} aria-label="Duyurular">
      {bannerlar.map((x) => {
        const on = x === aktif;
        return (
          <button
            type="button" key={x.tip} onClick={x.ac} aria-hidden={!on} tabIndex={on ? 0 : -1}
            className={`msb-kart ${on ? (cikan ? 'on gir' : 'on') : x.tip === cikan ? 'cik' : ''}`}
          >
            {x.foto && <img src={fotoYolu(x.foto)} alt="" />}
            <span className="msb-yazi"><b>{x.baslik}</b><small>{x.alt}</small><i>{x.dugme}</i></span>
          </button>
        );
      })}
      {!tek && (
        <div className="msb-cubuklar">
          {bannerlar.map((x) => (
            <button type="button" key={x.tip} className={x === aktif ? 'on' : ''} onClick={() => gec(x.tip)} aria-label={x.baslik} aria-current={x === aktif}>
              <span>{x === aktif && <i onAnimationEnd={siradaki} />}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
