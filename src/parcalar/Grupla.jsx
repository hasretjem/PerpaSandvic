import { useState } from 'react';
import { BOS_GRUP, EN_COK_KISI, ata, birimler, icecekKalemiMi, kisiAdi } from '../grup';
import { Ikon, Sayac } from './parcalar';

// Sepetin en üstündeki "Siparişini grupla" kutusu
export function GrupBanner({ grup, setGrup, durum, uyari, kutuRef }) {
  const [adAcik, setAdAcik] = useState(() => (grup.adlar || []).some(Boolean));
  if (!durum.gerekli) return null;
  const toplu = grup.mod === 'toplu';
  const adYaz = (i, v) => setGrup((g) => { const adlar = [...(g.adlar || [])]; adlar[i] = v; return { ...g, adlar }; });
  return (
    <section ref={kutuRef} className={`grup-kutu ${durum.tamam ? 'tamam' : ''} ${uyari && !durum.tamam ? 'uyarili' : ''}`}>
      <div className="grup-ust">
        <span className="grup-ikon"><Ikon ad={durum.tamam ? 'tik' : 'kisiler'} boyut={26} renk="#fff" kalinlik={durum.tamam ? 3 : 2} /></span>
        <div>
          <h2>{durum.tamam ? (toplu ? 'Siparişin gruplandı' : 'Tek kişilik sipariş') : 'Siparişini grupla'}</h2>
          <p>{durum.tamam
            ? (toplu ? 'Herkesin yemeğini ayrı ayrı koyacağız.' : 'Hepsini bir kişilik hazırlayacağız.')
            : 'Bu sipariş kaç kişilik? Herkesin yemeğini ayrı kaba koyalım.'}</p>
        </div>
      </div>
      <div className="grup-secim">
        <button type="button" className={grup.mod === 'tek' ? 'on' : ''} aria-pressed={grup.mod === 'tek'} onClick={() => setGrup((g) => ({ ...g, mod: 'tek' }))}>Tek kişilik</button>
        <button type="button" className={toplu ? 'on' : ''} aria-pressed={toplu} onClick={() => setGrup((g) => ({ ...BOS_GRUP, ...g, mod: 'toplu' }))}>Birden fazla kişi</button>
      </div>
      {toplu && (
        <>
          <div className="grup-kisi">
            <span>Kaç kişisiniz?</span>
            <Sayac
              adet={grup.kisi}
              artiPasif={grup.kisi >= EN_COK_KISI}
              onArti={() => setGrup((g) => ({ ...g, kisi: Math.min(EN_COK_KISI, g.kisi + 1) }))}
              onEksi={() => setGrup((g) => ({ ...g, kisi: Math.max(2, g.kisi - 1) }))}
            />
          </div>
          {adAcik ? (
            <div className="grup-adlar">
              {Array.from({ length: grup.kisi }, (_, i) => (
                <input key={i} className="alan" value={grup.adlar?.[i] || ''} maxLength={16} placeholder={`${i + 1}. Kişi`} aria-label={`${i + 1}. kişinin adı`} onChange={(e) => adYaz(i, e.target.value)} />
              ))}
            </div>
          ) : (
            <button type="button" className="bag kucuk" onClick={() => setAdAcik(true)}><Ikon ad="arti" boyut={18} /> İsim yaz (isteğe bağlı)</button>
          )}
          {durum.kalan > 0 && <p className="grup-kalan" role="status">👇 Aşağıda her ürünün kime ait olduğunu seç: <b>{durum.kalan} ürün kaldı</b></p>}
        </>
      )}
      {uyari && !grup.mod && <p className="grup-kalan" role="alert">Göndermeden önce buradan seçim yapar mısın? 🙂</p>}
    </section>
  );
}

// Sepet satırının altında: bu ürün kimin?
export function KisiSec({ k, grup, setGrup, menu, uyari }) {
  const icecek = icecekKalemiMi(k, menu);
  return (
    <div className="kisi-sec">
      {birimler(grup, k).map((secili, i) => (
        <div key={i} className={`kisi-satir ${secili == null && !icecek ? 'bos' : ''} ${uyari && secili == null && !icecek ? 'eksik' : ''}`}>
          <span className="kisi-soru">{k.adet > 1 ? `${i + 1}. ${k.tip === 'urun' && !k.adetli && !icecek ? 'porsiyon' : 'adet'} kimin?` : 'Kimin?'}{icecek && secili == null && <small> (seçmezsen ortaya)</small>}</span>
          <div className="kisi-haplar">
            {[...Array.from({ length: grup.kisi }, (_, n) => n + 1), 0].map((no) => (
              <button type="button" key={no} className={secili === no ? 'on' : ''} aria-pressed={secili === no} onClick={() => setGrup((g) => ata(g, k, i, no))}>{no ? kisiAdi(grup, no) : 'Ortaya'}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
