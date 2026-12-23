import { useRef, useState } from 'react';
import { SITE, WHATSAPP_NO } from '../ayarlar';
import { NASIL, ayirtHatalari, ayirtMesaji } from '../balik';
import { TL, adresYazi, whatsappLinki } from '../mantik';
import { git } from '../yonlendirme';
import { FotoBuyuk, Gorsel, Ikon, Pencere, Sayac, fotoYolu } from './parcalar';

// Ana sayfadaki "Balık Günü" banner'ına dokununca: iki tabak + ayırtma formu (WhatsApp'tan hazır mesaj)
export function BalikGunu({ acik, kapat, d, musteri }) {
  const adresVar = musteri.dis ? musteri.tabela && musteri.acikAdres : musteri.blok && musteri.kat && musteri.daire;
  const [f, setF] = useState(() => ({ adet: {}, nasil: '', saat: '', ad: musteri.ad || '', adres: adresVar ? adresYazi(musteri) : '' }));
  const [denendi, setDenendi] = useState(false);
  const [buyuk, setBuyuk] = useState(null); // tam ekran açılan fotoğraf: { src, ad }
  const kutu = useRef(null);
  if (!d) return null;
  const yaz = (x) => setF((o) => ({ ...o, ...x }));
  const siparisVar = d.hazir && !d.bitti;
  const formAcik = d.ayirtilir;
  // Pencere açıkken biten ürün ya da geçen saat mesaja girmesin
  const secim = {
    ...f,
    adet: Object.fromEntries(d.urunler.filter((u) => !u.bitti).map((u) => [u.key, Math.min(f.adet[u.key] || 0, u.kalan ?? 20)])),
    saat: d.saatler.includes(f.saat) ? f.saat : '',
  };
  const h = denendi ? ayirtHatalari(secim) : {};
  const adetYaz = (u, n) => yaz({ adet: { ...f.adet, [u.key]: Math.max(0, Math.min(u.kalan ?? 20, n)) } });

  function menuyeGit() {
    let gitti = false;
    const g = () => { if (gitti) return; gitti = true; window.removeEventListener('popstate', g); setTimeout(() => git('/menu/sicak'), 0); };
    window.addEventListener('popstate', g);
    setTimeout(g, 400);
    kapat();
  }
  function gonder() {
    setDenendi(true);
    if (Object.keys(ayirtHatalari(secim)).length) {
      setTimeout(() => kutu.current?.querySelector('.bg-hata')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      return;
    }
    location.href = whatsappLinki(WHATSAPP_NO, ayirtMesaji(secim, d));
  }
  const alt = formAcik
    ? <><button type="button" className="ana-dugme wp" onClick={gonder}><Ikon ad="wp" renk="#fff" /> WhatsApp'tan ayırt</button><p className="bg-son">WhatsApp açılınca Gönder'e basın. Biz onaylayınca yeriniz ayrılmış olur.</p></>
    : siparisVar ? <button type="button" className="ana-dugme" onClick={menuyeGit}>Menüden sipariş ver</button>
      : null;

  return (
    <>
    <Pencere acik={acik} kapat={kapat} baslik={d.baslik} alt={alt}>
      <div className="bg" ref={kutu}>
        {d.foto && (
          <button type="button" className="bg-foto-dugme" aria-label="Fotoğrafı büyüt" onClick={() => setBuyuk({ src: d.foto, ad: d.baslik })}>
            <img className="bg-foto" src={fotoYolu(d.foto)} alt="Masada hamsi tava ve hamsi buğulama, yanlarında mevsim salata" />
            <span className="buyut-ipucu"><Ikon ad="buyut" boyut={16} /> Büyüt</span>
          </button>
        )}
        <p className="bg-giris">{d.bitti || (d.dolu && d.yarin) ? d.alt : 'Hamsiyi o sabah taze alır, taze taze pişiririz. O yüzden sınırlı sayıda. Mevsim salata fiyata dahil.'}</p>
        {formAcik && h.adet && <p className="bg-hata" role="alert">{h.adet}</p>}
        {d.tur === 'her' && <p className="bg-bilgi">Ayırtma {d.ayirtGunu.toLocaleLowerCase('tr-TR')} günü bu sayfadan açılır.</p>}
        {d.tur === 'bugun' && !d.hazir && <p className="bg-bilgi">Hamsiler saat {SITE.yemekSaati || '10:00'} gibi menüde açılır, buradan sipariş verebilirsiniz.</p>}
        <div className="bg-urunler">
          {d.urunler.map((u) => (
            <div key={u.key} className={`bg-urun ${u.bitti ? 'bitti' : ''} ${formAcik && secim.adet[u.key] > 0 ? 'on' : ''}`}>
              <button type="button" className="bg-urun-buyut" aria-label={`${u.ad} fotoğrafını büyüt`} disabled={!u.foto} onClick={() => setBuyuk({ src: u.foto, ad: u.ad })}>
                <Gorsel src={u.foto} ad={u.ad} className="bg-urun-foto" />
                {u.foto && <i><Ikon ad="buyut" boyut={13} renk="#fff" /></i>}
              </button>
              <span className="bg-urun-yazi"><b>{u.ad}</b><small>{u.bitti ? 'Tükendi' : [u.fiyat > 0 ? TL(u.fiyat) : '', u.kalan != null ? `Son ${u.kalan} porsiyon` : ''].filter(Boolean).join(' · ')}</small></span>
              {formAcik && !u.bitti && (secim.adet[u.key] > 0
                ? <Sayac adet={secim.adet[u.key]} artiPasif={secim.adet[u.key] >= (u.kalan ?? 20)} onArti={() => adetYaz(u, secim.adet[u.key] + 1)} onEksi={() => adetYaz(u, secim.adet[u.key] - 1)} />
                : <button type="button" className="bg-sec" aria-label={`${u.ad} seç`} onClick={() => adetYaz(u, 1)}>Seç</button>)}
            </div>
          ))}
        </div>
        {formAcik && (
          <>
            <h3>Nasıl alacaksınız?</h3>
            {h.nasil && <p className="bg-hata" role="alert">{h.nasil}</p>}
            <div className="bg-haplar tek">
              {NASIL.map((n) => <button type="button" key={n.id} className={f.nasil === n.id ? 'on' : ''} aria-pressed={f.nasil === n.id} onClick={() => yaz({ nasil: n.id })}>{n.ad}</button>)}
            </div>
            {f.nasil === 'paket' && (
              <>
                <h3>Nereye?</h3>
                {h.adres && <p className="bg-hata" role="alert">{h.adres}</p>}
                <input className="alan" value={f.adres} maxLength={160} aria-label="Adres" placeholder="Örn. A5 497" onChange={(e) => yaz({ adres: e.target.value })} />
              </>
            )}
            <h3>{NASIL.find((n) => n.id === f.nasil)?.soru || 'Saat kaçta?'}</h3>
            {h.saat && <p className="bg-hata" role="alert">{h.saat}</p>}
            <div className="bg-haplar">
              {d.saatler.map((s) => <button type="button" key={s} className={secim.saat === s ? 'on' : ''} aria-pressed={secim.saat === s} onClick={() => yaz({ saat: s })}>{s}</button>)}
            </div>
            <h3>İsminiz</h3>
            {h.ad && <p className="bg-hata" role="alert">{h.ad}</p>}
            <input className="alan" value={f.ad} maxLength={40} aria-label="İsminiz" autoComplete="name" onChange={(e) => yaz({ ad: e.target.value })} />
          </>
        )}
      </div>
    </Pencere>
    <FotoBuyuk acik={!!buyuk} kapat={() => setBuyuk(null)} src={buyuk?.src} ad={buyuk?.ad} />
    </>
  );
}
