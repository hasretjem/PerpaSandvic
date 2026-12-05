import { useState } from 'react';
import { BOY_ADI, TL, sandvicKalemi } from '../mantik';
import { Ikon, Pencere } from '../parcalar/parcalar';

// Online sandviç: ekmek boyu, varsa soru (örn. hangi ezme), ekstra malzeme ve not — alttan açılan pencere
export default function SandvicSec({ acik, kapat, urun, baslangicBoy, byo, sepeteKoy }) {
  const boylar = Object.keys(urun?.boylar || {});
  const [boy, setBoy] = useState(baslangicBoy && urun?.boylar?.[baslangicBoy] ? baslangicBoy : boylar[boylar.length - 1]);
  const [secim, setSecim] = useState({});
  const [ekstra, setEkstra] = useState({});
  const [ekstraAcik, setEkstraAcik] = useState(false);
  const [not, setNot] = useState('');
  if (!urun) return null;

  const ekstralar = (byo?.malzemeler || []).filter((m) => m.fiyat?.[boy] != null);
  const kalem = sandvicKalemi(urun, boy, secim, ekstra, byo, not);
  const ekstraSayi = Object.values(ekstra).reduce((t, a) => t + a, 0);
  const degis = (key, fark) => setEkstra((e) => {
    const n = Math.max(0, Math.min(5, (e[key] || 0) + fark));
    const k = { ...e, [key]: n };
    if (!n) delete k[key];
    return k;
  });

  return (
    <Pencere
      acik={acik}
      kapat={kapat}
      baslik={urun.ad}
      alt={<button type="button" className="ana-dugme" onClick={() => { sepeteKoy(kalem); kapat(); }}>Sepete ekle · {TL(kalem.birim)}</button>}
    >
      <div className="ss-blok">
        <h3>Ekmek</h3>
        <div className="porsiyon-sec">
          {boylar.map((b) => (
            <button type="button" key={b} className={boy === b ? 'on' : ''} onClick={() => setBoy(b)}>
              <span>{BOY_ADI[b]}</span><b>{TL(urun.boylar[b].fiyat)}</b>
            </button>
          ))}
        </div>
      </div>

      {(urun.sorular || []).map((q) => (
        <div key={q.index} className="ss-blok">
          <h3>{q.soru}</h3>
          <div className="ss-secenekler">
            {q.secenekler.map((o, i) => {
              const secili = secim[q.index] != null ? Number(secim[q.index]) === o.id : i === 0;
              return (
                <button type="button" key={o.id} className={secili ? 'on' : ''} onClick={() => setSecim((s) => ({ ...s, [q.index]: o.id }))}>
                  {secili && <Ikon ad="tik" boyut={16} />} {o.ad}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {ekstralar.length > 0 && (
        <div className="ss-blok">
          <button type="button" className="ss-ekstra-ac" onClick={() => setEkstraAcik((a) => !a)}>
            <span>Ekstra malzeme ekle{ekstraSayi ? ` · ${ekstraSayi} seçildi` : ''}</span>
            <Ikon ad={ekstraAcik ? 'eksi' : 'arti'} boyut={18} />
          </button>
          {ekstraAcik && (
            <div className="ss-ekstralar">
              {ekstralar.map((m) => {
                const a = ekstra[m.key] || 0;
                return (
                  <div key={m.key} className={`ss-ekstra ${a ? 'on' : ''}`}>
                    <span className="ss-ekstra-ad">{m.ad}<small>+{TL(m.fiyat[boy])}</small></span>
                    {a > 0 && <button type="button" aria-label="Azalt" onClick={() => degis(m.key, -1)}><Ikon ad="eksi" boyut={16} /></button>}
                    {a > 0 && <b>{a}</b>}
                    <button type="button" aria-label="Ekle" onClick={() => degis(m.key, 1)}><Ikon ad="arti" boyut={16} /></button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="ss-blok">
        <h3>Not <small>(isteğe bağlı)</small></h3>
        <textarea className="alan" rows={2} maxLength={200} value={not} onChange={(e) => setNot(e.target.value)} placeholder="Örn. domates olmasın" />
      </div>
    </Pencere>
  );
}
