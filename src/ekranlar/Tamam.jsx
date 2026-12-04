import { useEffect, useState } from 'react';
import { siparisDurum } from '../api';
import { WHATSAPP_NO } from '../ayarlar';
import { git } from '../yonlendirme';
import { Ikon } from '../parcalar/parcalar';
import { SiparisIcerik } from './Ana';

const YAZI = {
  bekliyor: { baslik: 'Siparişiniz kasada onay bekliyor', alt: 'Onaylanınca hemen hazırlamaya başlıyoruz.', sinif: 'bekliyor' },
  onaylandi: { baslik: 'Siparişiniz onaylandı, hazırlanıyor 👨‍🍳', alt: 'Afiyet olsun! Kısa sürede kapınızda.', sinif: 'onay' },
  reddedildi: { baslik: 'Siparişinizi şu an alamıyoruz 😔', alt: '', sinif: 'red' },
};

// Sipariş durumu: 10 sn'de bir sorulur, karar verilince durur.
export default function Tamam({ id, gecmis, durumGuncelle }) {
  const kayit = gecmis.find((g) => g.id === id);
  const [durum, setDurum] = useState(kayit?.durum || 'bekliyor');
  const [sebep, setSebep] = useState(kayit?.sebep || '');

  useEffect(() => {
    if (!id || durum !== 'bekliyor') return undefined;
    let iptal = false;
    async function sor() {
      try {
        const d = await siparisDurum(id);
        if (iptal || !d) return;
        if (d.durum !== 'bekliyor') {
          setDurum(d.durum);
          setSebep(d.red_sebebi || '');
          durumGuncelle(id, d.durum, d.red_sebebi || '');
        }
      } catch { /* sonraki turda tekrar */ }
    }
    sor();
    const t = setInterval(sor, 10000);
    return () => { iptal = true; clearInterval(t); };
  }, [id, durum]); // eslint-disable-line react-hooks/exhaustive-deps

  const y = YAZI[durum] || YAZI.bekliyor;
  return (
    <div className="tamam-sayfa">
      <div className={`durum-kart ${y.sinif}`}>
        <div className="durum-ikon">
          {durum === 'bekliyor' ? <span className="nabiz" /> : <Ikon ad={durum === 'onaylandi' ? 'tik' : 'kapat'} boyut={34} renk="#fff" kalinlik={3} />}
        </div>
        <h1>{y.baslik}</h1>
        {kayit?.kod && <p>Sipariş no: <b>{kayit.kod}</b></p>}
        <p>{durum === 'reddedildi' ? (sebep ? `Sebep: ${sebep}` : 'Detay için bize WhatsApp\'tan yazabilirsiniz.') : y.alt}</p>
      </div>

      {kayit && (
        <section className="kart-bolum">
          <h2>Sipariş içeriği</h2>
          <SiparisIcerik siparis={kayit} />
        </section>
      )}

      <div className="tamam-dugmeler">
        <a className="ikinci-dugme genis" href={`https://wa.me/${WHATSAPP_NO}`}><Ikon ad="wp" /> Bize WhatsApp'tan yazın</a>
        <button type="button" className="ana-dugme" onClick={() => git('/', { degistir: true })}>Ana sayfaya dön</button>
      </div>
    </div>
  );
}
