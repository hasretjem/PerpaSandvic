import { useEffect, useMemo, useRef, useState } from 'react';
import { TL, byoFiyat, byoKalemi, ekmekKartlari, ekmekEngelli, tukendiMi } from '../mantik';
import { useEkmekSayaci } from '../parcalar/EkmekSecici';
import EkmekDugmeleri from '../parcalar/EkmekDugmeleri';
import { git, geri } from '../yonlendirme';
import { Gorsel, Ikon, NotPenceresi } from '../parcalar/parcalar';
import SandvicYigin from '../parcalar/SandvicYigin';
import { ekmekKati, malzemeGorseli } from '../sandvic';

// Kendi sandviçini yap: Kahvaltı ve Sandviç'te aynı ekran. Üstte seçilen ekmekle yandan kesit sandviç:
// dokunulan malzeme düşüp yerine oturur, sepete eklenince sandviç sıkıca kapanır. Malzemeler aşağı kaydırılınca sandviç
// küçülmeden yukarı kayar (üst ekmek başlığın altına girer), yukarı dönünce tam görünür. Ekmek: boy + tür düğmeleri.
export default function Yap({ menu, boyBaslangic, sepeteKoyByo, sepetAdet }) {
  const byo = menu?.byo;
  const [ekmekKod, setEkmekKod] = useState(null);
  const [secim, setSecim] = useState({});
  const [not, setNot] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [eklendi, setEklendi] = useState(false);
  const [kapali, setKapali] = useState(false);
  const sayfaRef = useRef(null);
  // Malzeme listesi kaydırıldıkça 0 → 1: sandviç alanı üstten kısalır
  const kaydir = (e) => {
    const p = Math.max(0, Math.min(1, e.currentTarget.scrollTop / 90));
    sayfaRef.current?.style.setProperty('--p', p.toFixed(3));
  };

  // Sandviç sayfasındaki ekmek kartlarının aynısı (boy + ekmek tek seçimde), tek satırda
  const ekmekFiyat = (k) => byo?.ekmekler?.find((e) => e.key === k.ekmekKey)?.fiyat?.[k.boy];
  const kartlar = useMemo(() => ekmekKartlari(menu).filter((k) => k.ekmekKey && ekmekFiyat(k) != null), [menu]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tükenen ekmek seçilemez: seçili ekmek tükenirse ilk müsait ekmeğe geçer
  useEkmekSayaci(kartlar);
  const musaitler = kartlar.filter((k) => !ekmekEngelli(k));
  const kart = musaitler.find((k) => k.kod === ekmekKod)
    || musaitler.find((k) => k.boy === (boyBaslangic || 'buyuk')) || musaitler[0] || null;
  const boy = kart?.boy || boyBaslangic || 'buyuk';
  const seciliEkmek = kart?.ekmekKey || null;
  const malzemeler = useMemo(() => (byo?.malzemeler || []).filter((m) => m.fiyat?.[boy] != null), [byo, boy]);
  // Seçilmiş malzeme sonradan tükenirse seçimden çıkar
  const tukenenSecili = Object.keys(secim).filter((k) => tukendiMi(byo?.malzemeler?.find((m) => m.key === k)));
  useEffect(() => {
    if (tukenenSecili.length) setSecim((s) => { const y = { ...s }; tukenenSecili.forEach((k) => delete y[k]); return y; });
  }, [tukenenSecili.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const fiyat = byo ? byoFiyat(byo, boy, seciliEkmek, secim) : 0;
  const secilenler = Object.entries(secim).filter(([, a]) => a > 0);
  const ekmek = useMemo(() => ekmekKati(kart), [kart?.boy, kart?.tur, kart?.kod]); // eslint-disable-line react-hooks/exhaustive-deps
  const yiginSecim = useMemo(() => secilenler.map(([key, adet]) => ({ key, adet, ad: byo?.malzemeler?.find((m) => m.key === key)?.ad })),
    [JSON.stringify(secim), byo]); // eslint-disable-line react-hooks/exhaustive-deps
  // Bu ekmeğin malzeme katlarını boşta önceden yükle: dokununca görsel hazır olsun
  useEffect(() => {
    if (!ekmek) return undefined;
    const t = setTimeout(() => malzemeler.forEach((m) => { const src = malzemeGorseli(m.ad, ekmek); if (src) new Image().src = src; }), 600);
    return () => clearTimeout(t);
  }, [ekmek, malzemeler]);

  function degistir(key, fark) {
    if (eklendi) return;
    setSecim((s) => {
      const yeni = Math.max(0, Math.min(5, (s[key] || 0) + fark));
      const kopya = { ...s, [key]: yeni };
      if (!yeni) delete kopya[key];
      return kopya;
    });
  }

  function ekle() {
    sepeteKoyByo(byoKalemi(byo, boy, seciliEkmek, secim, not));
    setEklendi(true);
    setKapali(true);
    setTimeout(() => {
      setEklendi(false);
      setKapali(false);
      setSecim({});
      setNot('');
    }, 1700);
  }

  if (!byo) {
    return (
      <div className="yap-sayfa">
        <UstSatir sepetAdet={sepetAdet} />
        <div className="iskelet" style={{ margin: 16, flex: 1 }} />
      </div>
    );
  }

  return (
    <div className="yap-sayfa" ref={sayfaRef}>
      <UstSatir sepetAdet={sepetAdet} />

      <SandvicYigin ekmek={ekmek} secim={yiginSecim} kapali={kapali} />

      <div className="yap-secim">
        <EkmekDugmeleri kartlar={kartlar} secili={kart?.kod} sec={(k) => setEkmekKod(k.kod)} />
      </div>

      {/* Seçilenler artık sandviçte görünüyor; ekran okuyucu için yazılı özet */}
      <div className="gizli-yazi" aria-live="polite">
        {kart?.ad}{secilenler.length ? `: ${secilenler.map(([key, a]) => `${malzemeler.find((x) => x.key === key)?.ad || ''}${a > 1 ? ` ×${a}` : ''}`).join(', ')}` : ''}
      </div>

      <div className="malzeme-izgara" onScroll={kaydir}>
        {malzemeler.map((m, i) => {
          const a = secim[m.key] || 0;
          // Tükenen malzeme yerinde kalır; gri, "Tükendi" yazar, eklenemez
          const tk = tukendiMi(m);
          return (
            <div key={m.key} className={`malzeme ${a ? 'secili' : ''} ${tk ? 'tukendi' : ''}`} style={{ '--sira': i }}>
              <button type="button" className="malzeme-dugme" onClick={() => { if (!tk) degistir(m.key, 1); }} aria-label={`${m.ad} ${tk ? 'tükendi' : 'ekle'}`} disabled={tk}>
                <Gorsel src={m.foto} ad={m.ad} yuvarlak dekupe={m.dekupe} zemin={m.dekupe ? m.zemin : undefined} />
                <span className="malzeme-isim">{m.ad}</span>
                <span className="malzeme-fiyat">{tk ? 'Tükendi' : `+${TL(m.fiyat[boy])}`}</span>
              </button>
              {a > 0 && (
                <>
                  <span className="malzeme-rozet" key={a}>{a}</span>
                  <button type="button" className="malzeme-eksi" onClick={() => degistir(m.key, -1)} aria-label={`${m.ad} azalt`}><Ikon ad="eksi" boyut={16} renk="#fff" kalinlik={3} /></button>
                </>
              )}
            </div>
          );
        })}
      </div>

      <footer className="yap-alt">
        {not && <p className="urun-not">Notun: {not}</p>}
        <div className="yap-alt-satir">
          <button type="button" className="ikinci-dugme" onClick={() => setNotAcik(true)}><Ikon ad="not" boyut={20} /> {not ? 'Not ✓' : 'Not ekle'}</button>
          <button type="button" className={`ana-dugme ${eklendi ? 'tamam' : ''}`} onClick={ekle} disabled={eklendi || !seciliEkmek}>
            {eklendi ? <><Ikon ad="tik" /> Sepete eklendi</> : !seciliEkmek && kartlar.length ? <>Ekmek tükendi</> : <>Sepete ekle · {TL(fiyat)}</>}
          </button>
        </div>
      </footer>

      <NotPenceresi acik={notAcik} kapat={() => setNotAcik(false)} deger={not} kaydet={setNot} baslik="Sandviçin için not" />
    </div>
  );
}

function UstSatir({ sepetAdet }) {
  return (
    <header className="ust-serit">
      <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
      <h1>Kendi sandviçini yap</h1>
      <div className="ust-sag">
        {sepetAdet > 0 && (
          <button type="button" className="ust-sepet" onClick={() => git('/sepet')} aria-label="Sepete git">
            <Ikon ad="sepet" /><span className="rozet">{sepetAdet}</span>
          </button>
        )}
      </div>
    </header>
  );
}
