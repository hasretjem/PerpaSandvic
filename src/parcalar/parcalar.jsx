import { useState } from 'react';
import { TL } from '../mantik';
import { geri, git, useKatman } from '../yonlendirme';
import { TABLET, sepeteGit } from '../tablet';
import { hazirNotDegis, hazirNotVar } from '../tercih';

// ---- İkonlar (çizgi ikonlar, emoji yok) ----
const ikonYol = {
  geri: 'm15 18-6-6 6-6',
  sepet: 'M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8z M9 8V6a3 3 0 0 1 6 0v2',
  arti: 'M12 5v14 M5 12h14',
  eksi: 'M5 12h14',
  kapat: 'M6 6l12 12 M18 6 6 18',
  not: 'M4 20h4l10-10-4-4L4 16v4z M13.5 6.5l4 4',
  bina: 'M3 21h18 M5 21V5l7-3 7 3v16 M9 9h2 M13 9h2 M9 13h2 M13 13h2 M10 21v-3h4v3',
  kisiler: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18 14.4c2.1.8 3.5 2.8 3.5 5.6',
  nakit: 'M2.5 6.5h19v11h-19z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z M5.8 12h.01 M18.2 12h.01',
  kart: 'M4.5 5.5h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z M2.5 10h19 M6 14.5h4',
  asagi: 'm6 9 6 6 6-6',
  sag: 'm9 6 6 6-6 6',
  tik: 'm5 12.5 4.5 4.5L19 7.5',
  sandvic: 'M3 11c0-3.3 4-6 9-6s9 2.7 9 6H3z M3 14h18 M4 17h16v.5c0 .8-.7 1.5-1.5 1.5h-13c-.8 0-1.5-.7-1.5-1.5V17z',
  wp: 'M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z',
  buyut: 'M15 3h6v6 M9 21H3v-6 M21 3l-7 7 M3 21l7-7',
};
export function Ikon({ ad, boyut = 22, renk = 'currentColor', kalinlik = 2 }) {
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="none" stroke={renk} strokeWidth={kalinlik} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ikonYol[ad].split(' M').map((d, i) => <path key={i} d={i ? `M${d}` : d} />)}
    </svg>
  );
}

// Fotoğraf yoksa yumuşak renkli yer tutucu
const TONLAR = ['#FDE9D6', '#FCEFC9', '#F6DDD2', '#E9F1DF', '#F3E3EE', '#E6EEF6'];
export const fotoYolu = (f) => (!f ? null : /^(https?:)?\/\//.test(f) || f.startsWith('/') ? f : `/foto/${f}`);

// zemin: arka planı silinmiş (dekupe) malzeme fotoğrafı, malzeme grubunun renginde dairede durur
export function Gorsel({ src: ham, ad, yuvarlak, dekupe, zemin, className = '', style }) {
  const [hata, setHata] = useState(false);
  const src = fotoYolu(ham);
  const ton = TONLAR[[...(ad || 'x')].reduce((t, c) => t + c.charCodeAt(0), 0) % TONLAR.length];
  if (src && !hata) {
    const st = zemin ? { background: zemin, ...style } : style;
    return <img className={`gorsel ${yuvarlak ? 'yuvarlak' : ''} ${dekupe || zemin ? 'dekupe' : ''} ${className}`} src={src} alt={ad || ''} loading="lazy" decoding="async" onError={() => setHata(true)} style={st} />;
  }
  return (
    <div className={`gorsel bos ${yuvarlak ? 'yuvarlak' : ''} ${className}`} style={{ background: ton, ...style }} role="img" aria-label={ad || ''}>
      <Ikon ad="sandvic" boyut={34} renk="#B4693A" kalinlik={1.6} />
    </div>
  );
}

export function Sayac({ adet, onArti, onEksi, buyuk, artiPasif, etiket }) {
  return (
    <div className={`sayac ${buyuk ? 'buyuk' : ''}`}>
      <button type="button" aria-label="Azalt" onClick={onEksi}><Ikon ad="eksi" boyut={20} /></button>
      <span className={`sayac-adet ${etiket ? 'sayac-etiketli' : ''}`} key={adet}>{adet}{etiket ? ` ${etiket}` : ''}</span>
      <button type="button" aria-label="Artır" onClick={onArti} disabled={artiPasif} className={artiPasif ? 'pasif' : ''}><Ikon ad="arti" boyut={20} /></button>
    </div>
  );
}

export function UstSerit({ baslik, sag, geriYol }) {
  return (
    <header className="ust-serit">
      <button type="button" className="ust-geri" onClick={() => (geriYol ? git(geriYol) : geri())}>
        <Ikon ad="geri" /> <span>Geri</span>
      </button>
      <h1>{baslik}</h1>
      <div className="ust-sag">{sag}</div>
    </header>
  );
}

export function SepetDugmesi({ adet, toplam }) {
  if (!adet || TABLET) return null;
  return (
    <button type="button" className="sepet-dugmesi" onClick={() => sepeteGit()}>
      <span className="sepet-dugmesi-ikon" key={adet}>
        <Ikon ad="sepet" renk="#fff" />
        <span className="rozet" key={adet}>{adet}</span>
      </span>
      <span className="sepet-dugmesi-yazi">
        <b>Sepete git</b>
        <small>{TL(toplam)}</small>
      </span>
    </button>
  );
}

// Alttan açılan pencere (geri tuşu kapatır)
export function Pencere({ acik, kapat, baslik, children, alt }) {
  useKatman(acik, kapat);
  if (!acik) return null;
  return (
    <div className="pencere-ort" onClick={kapat}>
      <div className="pencere" role="dialog" aria-label={baslik} onClick={(e) => e.stopPropagation()}>
        <div className="pencere-tutamak" />
        <div className="pencere-ust">
          <h2>{baslik}</h2>
          <button type="button" className="pencere-kapat" onClick={kapat} aria-label="Kapat"><Ikon ad="kapat" /></button>
        </div>
        <div className="pencere-icerik">{children}</div>
        {alt && <div className="pencere-alt">{alt}</div>}
      </div>
    </div>
  );
}

// Dokununca nota eklenen / çıkan hazır kısa notlar; tezgah tabletinde yok
export function HazirNotlar({ liste, not, degis, enUzun }) {
  if (TABLET || !liste?.length) return null;
  return (
    <div className="hazir-notlar">
      {liste.map((ad) => {
        const on = hazirNotVar(not, ad);
        return <button type="button" key={ad} className={`tercih-hap ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => degis(hazirNotDegis(not, ad, enUzun))}>{ad}</button>;
      })}
    </div>
  );
}

// Kendin yap sayfalarının sağ üstü: sitede sepet, tezgah tabletinde sipariş ekranını açan düğme
export function SiparisBitir({ adet }) {
  return (
    <button type="button" className={TABLET ? 'tablet-bitir' : 'ust-sepet'} onClick={() => sepeteGit()} aria-label={TABLET ? 'Siparişi bitir' : 'Sepete git'}>
      {TABLET ? <>Siparişi bitir <b key={adet}>{adet}</b></> : <><Ikon ad="sepet" /><span className="rozet">{adet}</span></>}
    </button>
  );
}

export function NotPenceresi({ acik, kapat, deger, kaydet, baslik = 'Not ekle', hazir = null }) {
  const [metin, setMetin] = useState(deger || '');
  return (
    <Pencere
      acik={acik}
      kapat={kapat}
      baslik={baslik}
      alt={<button type="button" className="ana-dugme" onClick={() => { kaydet(metin.trim()); kapat(); }}>Notu kaydet</button>}
    >
      <HazirNotlar liste={hazir} not={metin} degis={setMetin} enUzun={200} />
      <textarea className="alan" rows={3} maxLength={200} autoFocus={!hazir || TABLET} value={metin} onChange={(e) => setMetin(e.target.value)} placeholder="Örn. az acılı olsun, domates olmasın" />
    </Pencere>
  );
}

export function FotoBuyuk({ acik, kapat, src, ad }) {
  useKatman(acik, kapat);
  if (!acik) return null;
  return (
    <div className="foto-buyuk" onClick={kapat}>
      <Gorsel src={src} ad={ad} className="foto-buyuk-img" />
      <button type="button" className="foto-buyuk-kapat" onClick={kapat}><Ikon ad="kapat" renk="#fff" /> Kapat</button>
    </div>
  );
}

export function Yukleniyor({ satir = 4 }) {
  return (
    <div className="iskelet-liste" aria-label="Yükleniyor">
      {Array.from({ length: satir }).map((_, i) => <div key={i} className="iskelet" />)}
    </div>
  );
}

// Ürün adı görselin sol altında (Hippos › Menü Düzenleme › "Sitede ürün adının yeri"): en çok 2 satır, uzun adda yazı küçülür
export const adGorseldeMi = (u) => u?.adYeri === 'golge' || u?.adYeri === 'etiket' || u?.adYeri === 'yazi';
export function FotoAd({ u, sayfa }) {
  if (!adGorseldeMi(u)) return null;
  const n = [...(u.ad || '')].length;
  const kademe = n <= 12 ? 0 : n <= 20 ? 1 : n <= 30 ? 2 : 3;
  const boy = sayfa ? [28, 25, 22, 19][kademe] : [19, 17, 15, 13][kademe];
  return <span className={`foto-ad ${u.adYeri} ${sayfa ? 'sayfa' : 'kart'}`} style={{ fontSize: boy }}>{u.ad}</span>;
}

// "Hamsi Tava ve Az Mevsim Salata": yanında verilen az porsiyon hep ikinci satırdan başlar
export function UrunAdi({ ad }) {
  const m = /^(.+\sve)\s+(az\s.+)$/i.exec(ad || '');
  return m ? <><span className="ad-satir">{m[1]} </span><span className="ad-satir">{m[2]}</span></> : ad;
}
