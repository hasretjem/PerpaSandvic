import { TL } from '../mantik';
import { git } from '../yonlendirme';
import { UstSerit } from '../parcalar/parcalar';

const DURUM_AD = { bekliyor: 'Onay bekliyor', onaylandi: 'Onaylandı', reddedildi: 'Alınamadı' };

export default function Gecmis({ gecmis, tekrarla }) {
  return (
    <div className="gecmis-sayfa">
      <UstSerit baslik="Siparişlerim" />
      {gecmis.length === 0 && <p className="bos-yazi">Henüz siparişiniz yok.</p>}
      <div className="gecmis-liste">
        {gecmis.map((s) => (
          <div key={s.id} className="kart-bolum gecmis-kart">
            <button type="button" className="gecmis-ust" onClick={() => git(`/tamam/${s.id}`)}>
              <span>
                <small>{new Date(s.tarih).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small>
                <b>{s.ozet}</b>
              </span>
              <span className={`durum-hap ${s.durum || 'bekliyor'}`}>{DURUM_AD[s.durum] || DURUM_AD.bekliyor}</span>
            </button>
            <div className="gecmis-alt">
              <b>{TL(s.toplam)}</b>
              <button type="button" className="tekrarla" onClick={() => tekrarla(s)}>Tekrarla</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
