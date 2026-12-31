import { Fragment, useEffect, useRef, useState } from 'react';
import { ACILIS, KAPANIS, KATLAR, ODEMELER, SITE, WHATSAPP_NO } from '../ayarlar';
import { perpaDisiAcikMi, siparisVer } from '../api';
import { TL, ekmekEklenebilir, formHatalari, kalemEkmekKarti, kalanYazi, kalemSatirlari, sepetBekleyenEkmekler, sepetSorunlari, sepetToplam, siparisDurumu, siparisGovdesi, telefonBicim, whatsappLinki, whatsappMesaji } from '../mantik';
import { grupDurumu, kimeEkle } from '../grup';
import { GrupBanner, KisiSec } from '../parcalar/Grupla';
import { NOT_UZUN, SANDVIC_NOTLARI, gorunenTercihler, tercihDegis, tercihNotu } from '../tercih';
import { sonTercihOku, sonTercihYaz } from '../depo';
import { git, geri } from '../yonlendirme';
import { HazirNotlar, Ikon, NotPenceresi, Pencere, Sayac } from '../parcalar/parcalar';

// Sepet + teslimat formu + ödeme. Aşağı kaydırılır.
export default function Sepet({ menu, menuTazele, sepet, setSepet, adetDegis, grup, setGrup, tercih, setTercih, musteri, setMusteri, siparisBitti }) {
  const [m, setM] = useState(musteri);
  const [dokunuldu, setDokunuldu] = useState({});
  const [katListe, setKatListe] = useState(false);
  const [notDuzen, setNotDuzen] = useState(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState('');
  const [basari, setBasari] = useState(null); // { kod, wpUrl }
  const formRef = useRef(null);
  const teslimatRef = useRef(null);
  const [disAcik, setDisAcik] = useState(false);
  useEffect(() => {
    let iptal = false;
    perpaDisiAcikMi().then((a) => { if (!iptal) setDisAcik(a); });
    return () => { iptal = true; };
  }, []);
  const [adresUyari, setAdresUyari] = useState(false);
  const grupRef = useRef(null);
  const [grupUyari, setGrupUyari] = useState(false);

  useEffect(() => { setMusteri({ ...m }); }, [m]); // eslint-disable-line react-hooks/exhaustive-deps

  const hatalar = formHatalari(m);
  const odemeSecili = ODEMELER.some((o) => o.id === m.odeme);
  const sorunlar = sepetSorunlari(sepet, menu);
  // Fırından çıkmasını bekleyen ekmek: sipariş alınır, ekmek çıkınca gönderilir (geri sayım saniyede bir)
  const bekleyen = sepetBekleyenEkmekler(sepet, menu);
  const [, setTik] = useState(0);
  useEffect(() => {
    if (!bekleyen.length) return undefined;
    const t = setInterval(() => setTik((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [bekleyen.length]);
  const sorunHarita = new Map(sorunlar.map((x) => [x.uid, x]));
  // Sipariş açık mı: elle kapatma + İstanbul saatiyle açılış/kapanış (sayfa açık dururken de yarım dakikada bir bakılır)
  const [, setSaatTik] = useState(0);
  useEffect(() => { const t = setInterval(() => setSaatTik((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const durum = siparisDurumu(SITE, ACILIS, KAPANIS);
  const grupD = grupDurumu(grup, sepet, menu);
  const hazir = durum.acik && grupD.tamam && sepet.length > 0 && Object.keys(hatalar).length === 0 && odemeSecili && !sorunlar.length;
  const toplam = sepetToplam(sepet);
  const gruplaniyor = grupD.gerekli && grup.mod === 'toplu';
  const siparisNotu = tercihNotu(tercih, sepet, menu);
  const [sonTercih] = useState(sonTercihOku);
  const hatirlat = (t) => sonTercih.includes(t.id) && !tercih.secili.includes(t.id) && !tercih.secili.includes(t.karsi);
  const notRef = useRef(null);
  // Not yazıldıkça kutu satır satır uzar
  useEffect(() => { const e = notRef.current; if (e) { e.style.height = 'auto'; e.style.height = `${e.scrollHeight + 4}px`; } }, [tercih.not]);
  const goster = (alan) => dokunuldu[alan] || dokunuldu._hepsi;

  const alan = (ad) => (e) => setM((x) => ({ ...x, [ad]: e.target.value }));

  function katYaz(e) {
    const v = e.target.value.replace(/\D/g, '').slice(0, 2);
    if (v === '' || (Number(v) >= 0 && Number(v) <= 13)) setM((x) => ({ ...x, kat: v === '0' ? '' : v }));
  }

  async function gonder() {
    setDokunuldu({ _hepsi: true });
    if (!hazir) {
      // Kime ait olduğu seçilmediyse önce o: seçim hiç yoksa üstteki kutuya, eksik ürün varsa o ürüne kay
      if (!sorunlar.length && !grupD.tamam) {
        setGrupUyari(true);
        const hedef = grup.mod === 'toplu' ? formRef.current?.querySelector('.kisi-satir.bos') : null;
        (hedef || grupRef.current)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      // Adres/teslimat bilgisi eksikse: o bölüme kay, samimi bir uyarı göster, ilk boş kutuya imleç koy
      if (!sorunlar.length && Object.keys(hatalar).length) {
        setAdresUyari(true);
        teslimatRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => teslimatRef.current?.querySelector('.hatali input, .hatali textarea, .hatali button')?.focus({ preventScroll: true }), 600);
        return;
      }
      formRef.current?.querySelector('.hatali, .sepet-satir.sorunlu')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setGonderiliyor(true);
    setHata('');
    try {
      // Göndermeden hemen önce menüyü tazele: bu arada tükenen ürün varsa sipariş gitmez
      let guncel = menu;
      try { guncel = await menuTazele(); } catch { /* bağlantı yoksa elimizdeki menüyle */ }
      const d = siparisDurumu(SITE, ACILIS, KAPANIS);
      if (!d.acik) { setHata(d.mesaj); return; }
      if (sepetSorunlari(sepet, guncel).length) {
        setHata('Sepetinizdeki bazı ürünler az önce tükendi. Lütfen işaretli ürünleri çıkarıp tekrar deneyin.');
        setTimeout(() => formRef.current?.querySelector('.sepet-satir.sorunlu')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
        return;
      }
      const gruplu = kimeEkle(grup, sepet, menu);
      const sonuc = await siparisVer(siparisGovdesi(gruplu, m, m.odeme, siparisNotu));
      const odemeAd = ODEMELER.find((o) => o.id === m.odeme)?.ad || '';
      const mesaj = whatsappMesaji({ kod: sonuc.kod, sepet: gruplu, musteri: m, odemeAd, not: siparisNotu });
      const wpUrl = whatsappLinki(WHATSAPP_NO, mesaj);
      sonTercihYaz(tercih.secili);
      siparisBitti({ id: sonuc.id, kod: sonuc.kod, sepet, toplam, odeme: m.odeme, not: siparisNotu });
      setBasari({ kod: sonuc.kod, id: sonuc.id, wpUrl });
    } catch (e) {
      const msj = String(e?.message || '');
      setHata(msj.startsWith('KAPALI: ')
        ? msj.slice(8) // sunucu: sipariş alımı kapalı (Site ayarları)
        : msj.includes('Failed to fetch')
          ? 'İnternet bağlantısı yok gibi görünüyor. Bağlantınızı kontrol edip tekrar deneyin.'
          : 'Sipariş gönderilemedi. Lütfen tekrar deneyin ya da bizi arayın.');
      if (msj.startsWith('KAPALI: ')) menuTazele().catch(() => {}); // güncel ayarlar gelsin, sayfa "Kapalı" görünsün
    } finally {
      setGonderiliyor(false);
    }
  }

  // Başarı mesajından 2,5 sn sonra WhatsApp kendiliğinden açılır
  useEffect(() => {
    if (!basari) return undefined;
    const t = setTimeout(() => { location.href = basari.wpUrl; }, 2500);
    return () => clearTimeout(t);
  }, [basari]);

  if (basari) {
    return (
      <div className="basari">
        <div className="basari-ikon"><Ikon ad="tik" boyut={44} renk="#fff" kalinlik={3} /></div>
        <h1>Siparişiniz bize ulaştı, teşekkür ederiz! 🙏</h1>
        <p className="basari-no">Sipariş no: <b>{basari.kod}</b></p>
        <p>Şimdi WhatsApp açılıyor. Mesajınız hazır, sadece <b>gönder</b> okuna basın 😊</p>
        <a className="ana-dugme wp" href={basari.wpUrl}><Ikon ad="wp" /> WhatsApp'ı aç</a>
        <button type="button" className="ikinci-dugme genis" onClick={() => git(`/tamam/${basari.id}`, { degistir: true })}>Siparişimin durumunu gör</button>
      </div>
    );
  }

  if (!sepet.length) {
    return (
      <div className="sepet-sayfa">
        <header className="ust-serit">
          <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
          <h1>Sepetim</h1>
          <div className="ust-sag" />
        </header>
        <div className="bos-sayfa">
          <Ikon ad="sepet" boyut={56} renk="#C9B6A2" kalinlik={1.5} />
          <p>Sepetiniz boş.</p>
          <button type="button" className="ana-dugme" onClick={() => git('/menu')}>Menüye göz at</button>
        </div>
      </div>
    );
  }

  return (
    <div className="sepet-sayfa" ref={formRef}>
      <header className="ust-serit">
        <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
        <h1>Sepetim</h1>
        <div className="ust-sag">
          <button type="button" className="bag" onClick={() => setSepet([])}>Boşalt</button>
        </div>
      </header>

      <GrupBanner grup={grup} setGrup={setGrup} durum={grupD} uyari={grupUyari} kutuRef={grupRef} />
      {bekleyen.length > 0 && (
        <div className="ekmek-uyari sepet-ekmek">
          {bekleyen.map((e) => <span key={e.kisa}>{e.kisa} <b>{kalanYazi(e.kalan)}</b> dk sonra sıcak sıcak çıkıyor 🙂 </span>)}
          Siparişin ekmek fırından çıkınca hazırlanıp gönderilir.
        </div>
      )}
      {sorunlar.length > 0 && (
        <div className="sepet-uyari">{sorunlar.every((x) => x.bos) ? <>Sepetinizde içi boş sandviç var. Siparişi göndermek için malzeme ekleyin ya da sandviçi çıkarın.</> : <>Sepetinizdeki {sorunlar.length === 1 ? 'bir ürün' : `${sorunlar.length} ürün`} şu an verilemiyor. Çıkarıp siparişinizi gönderebilirsiniz.</>}</div>
      )}
      <section className="kart-bolum">
        {sepet.map((k) => {
          const [, ...alt] = kalemSatirlari(k);
          const sorun = sorunHarita.get(k.uid);
          return (
            <Fragment key={k.uid}>
            <div className={`sepet-satir ${sorun ? 'sorunlu' : ''} ${gruplaniyor ? 'gruplu' : ''}`}>
              <div className="sepet-satir-yazi">
                <b>{k.adetli && <em className="adet-on">{k.adet} adet</em>}{k.ad}</b>
                {alt.map((s) => <small key={s}>{s.trim()}</small>)}
                {sorun && (
                  <span className="sepet-sorun">
                    {sorun.bos ? 'İçine malzeme seçilmedi' : sorun.neden === 'tükendi' ? 'Bu ürün tükendi 😔' : `Şu an verilemiyor: ${sorun.neden}`}
                    {sorun.bos && <button type="button" onClick={() => git(`/yap/${k.boy === 'buyuk' ? 'buyuk' : 'kucuk'}/${k.uid}`)}>Malzeme ekle</button>}
                    <button type="button" onClick={() => setSepet((s) => s.filter((x) => x.uid !== k.uid))}>Sepetten çıkar</button>
                  </span>
                )}
                <button type="button" className="bag kucuk" onClick={() => setNotDuzen(k)}>{k.not ? 'Notu düzenle' : '+ Not ekle'}</button>
              </div>
              <div className="sepet-satir-sag">
                <span className="fiyat">{TL(k.birim * k.adet)}</span>
                <Sayac adet={k.adet} artiPasif={ekmekEklenebilir(sepet, menu, kalemEkmekKarti(menu, k)) <= 0} onArti={() => adetDegis(k.uid, 1)} onEksi={() => adetDegis(k.uid, -1)} />
              </div>
            </div>
            {gruplaniyor && <KisiSec k={k} grup={grup} setGrup={setGrup} menu={menu} uyari={grupUyari} />}
            </Fragment>
          );
        })}
        <button type="button" className="bag ekle-bag" onClick={() => git('/menu')}><Ikon ad="arti" boyut={18} /> Başka ürün ekle</button>
      </section>

      <section className={`kart-bolum teslimat ${adresUyari && Object.keys(hatalar).length ? 'uyarili' : ''}`} ref={teslimatRef}>
        <h2>Teslimat bilgileri</h2>
        {adresUyari && Object.keys(hatalar).length > 0 && (
          <p className="adres-uyari" role="alert">📍 Siparişini nereye getirelim? Aşağıdaki adres bilgilerini doldurur musun? 🙂</p>
        )}
        <label className={`etiketli ${goster('ad') && hatalar.ad ? 'hatali' : ''}`}>
          <span>Adınız</span>
          <input className="alan" value={m.ad} onChange={alan('ad')} onBlur={() => setDokunuldu((d) => ({ ...d, ad: true }))} autoComplete="name" maxLength={40} placeholder="Ad Soyad" />
          {goster('ad') && hatalar.ad && <em>{hatalar.ad}</em>}
        </label>

        <div className={`etiketli ${goster('blok') && hatalar.blok ? 'hatali' : ''}`}>
          <span>{disAcik ? 'Neredesiniz?' : 'Blok'}</span>
          <div className={`iki-secim ${disAcik ? 'uclu' : ''}`}>
            {['A', 'B'].map((b) => (
              <button type="button" key={b} className={!m.dis && m.blok === b ? 'on' : ''} onClick={() => setM((x) => ({ ...x, dis: false, blok: b }))}>{b} Blok</button>
            ))}
            {disAcik && <button type="button" className={m.dis ? 'on' : ''} onClick={() => setM((x) => ({ ...x, dis: true }))}>Perpa dışı</button>}
          </div>
          {goster('blok') && hatalar.blok && <em>{hatalar.blok}</em>}
        </div>

        {m.dis ? (
          <>
            <label className={`etiketli ${goster('tabela') && hatalar.tabela ? 'hatali' : ''}`}>
              <span>Tabela adı</span>
              <input className="alan" value={m.tabela || ''} onChange={alan('tabela')} onBlur={() => setDokunuldu((d) => ({ ...d, tabela: true }))} autoComplete="organization" maxLength={60} placeholder="Kapıdaki tabelada yazan isim" />
              {goster('tabela') && hatalar.tabela && <em>{hatalar.tabela}</em>}
            </label>
            <label className={`etiketli ${goster('acikAdres') && hatalar.acikAdres ? 'hatali' : ''}`}>
              <span>Adres</span>
              <textarea className="alan" rows={2} value={m.acikAdres || ''} onChange={alan('acikAdres')} onBlur={() => setDokunuldu((d) => ({ ...d, acikAdres: true }))} autoComplete="street-address" maxLength={160} placeholder="Sokak, bina no, kat, kapı no" />
              {goster('acikAdres') && hatalar.acikAdres && <em>{hatalar.acikAdres}</em>}
              <small className="dis-bilgi">Sadece Perpa çevresine teslimat yapıyoruz.</small>
            </label>
          </>
        ) : (
        <div className="yan-yana">
          <label className={`etiketli ${goster('kat') && hatalar.kat ? 'hatali' : ''}`}>
            <span>Kat</span>
            <div className="kat-alan">
              <input className="alan" inputMode="numeric" value={m.kat} onChange={katYaz} onBlur={() => setDokunuldu((d) => ({ ...d, kat: true }))} placeholder="1–13" />
              <button type="button" className="kat-ac" onClick={() => setKatListe(true)} aria-label="Kat listesini aç"><Ikon ad="asagi" /></button>
            </div>
            {goster('kat') && hatalar.kat && <em>{hatalar.kat}</em>}
          </label>
          <label className={`etiketli ${goster('daire') && hatalar.daire ? 'hatali' : ''}`}>
            <span>Daire no</span>
            <input className="alan" value={m.daire} onChange={alan('daire')} onBlur={() => setDokunuldu((d) => ({ ...d, daire: true }))} maxLength={8} placeholder="Örn. 1245" />
            {goster('daire') && hatalar.daire && <em>{hatalar.daire}</em>}
          </label>
        </div>
        )}

        <label className={`etiketli ${goster('telefon') && hatalar.telefon ? 'hatali' : ''}`}>
          <span>Telefon</span>
          <input
            className="alan" type="tel" inputMode="tel" autoComplete="tel" value={m.telefon} placeholder="05xx xxx xx xx"
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d+()\s-]/g, '').slice(0, 20);
              // Otomatik doldurma / yapıştırma: hemen düzgün biçime çevir. Elle yazarken dokunma.
              setM((x) => ({ ...x, telefon: v.length - (x.telefon || '').length > 1 ? telefonBicim(v) : v }));
            }}
            onBlur={() => { setM((x) => ({ ...x, telefon: telefonBicim(x.telefon) || x.telefon })); setDokunuldu((d) => ({ ...d, telefon: true })); }}
          />
          {goster('telefon') && hatalar.telefon && <em>{hatalar.telefon}</em>}
        </label>
      </section>

      <section className="kart-bolum">
        <h2>Tercihleriniz <small className="tercih-ist">(isteğe bağlı)</small></h2>
        <div className="tercih-haplar">
          {gorunenTercihler(sepet, menu).some(hatirlat) && <p className="tercih-gecen"><i /> Geçen siparişinde seçmiştin, yine ister misin?</p>}
          {[1, 2].map((satir) => {
            const liste = gorunenTercihler(sepet, menu).filter((t) => t.satir === satir);
            return liste.length > 0 && (
              <div className="tercih-satir" key={satir}>
                {liste.map((t) => {
                  const on = tercih.secili.includes(t.id);
                  return (
                    <button type="button" key={t.id} className={`tercih-hap ${on ? 'on' : hatirlat(t) ? 'gecen' : ''}`} aria-pressed={on} onClick={() => setTercih((x) => tercihDegis(x, t.id))}>
                      <span className={`tercih-emoji ${t.esmer ? 'esmer' : ''}`} aria-hidden="true">{t.emoji}</span>{t.ad}{t.son && <span aria-hidden="true">{t.son}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>

      {/* Müşteriler "Not ekle" düğmesini fark etmiyor: not kutusu ödemeden hemen önce açık durur (Hasret, 31 Aralık) */}
      <section className="kart-bolum not-bolum">
        <h2>Siparişinize eklemek istediğiniz bir not var mı?</h2>
        <HazirNotlar liste={sepet.some((k) => k.tip === 'sandvic' || k.tip === 'byo') ? SANDVIC_NOTLARI : null} not={tercih.not} enUzun={NOT_UZUN} degis={(v) => setTercih((x) => ({ ...x, not: v }))} />
        <textarea
          ref={notRef} className="alan" rows={2} maxLength={NOT_UZUN} value={tercih.not}
          aria-label="Sipariş notunuz" placeholder="Buraya yazabilirsiniz (isteğe bağlı)"
          onChange={(e) => { const v = e.target.value; setTercih((x) => ({ ...x, not: v })); }}
        />
      </section>

      <section className={`kart-bolum ${dokunuldu._hepsi && !odemeSecili ? 'hatali' : ''}`}>
        <h2>Ödeme</h2>
        <p className="aciklama">Ödemeyi teslimatta yaparsınız.</p>
        <div className="odeme-izgara">
          {ODEMELER.map((o) => (
            <button type="button" key={o.id} className={`odeme ${m.odeme === o.id ? 'on' : ''}`} onClick={() => setM((x) => ({ ...x, odeme: o.id }))}>
              {o.logo
                ? <img className="odeme-logo" src={o.logo} alt="" width="44" height="44" />
                : <span className="odeme-logo" style={{ background: o.bg, color: o.fg }}><Ikon ad={o.ikon} boyut={28} /></span>}
              <span>{o.ad}</span>
            </button>
          ))}
        </div>
        {dokunuldu._hepsi && !odemeSecili && <em className="hata-yazi">Ödeme yöntemi seçin</em>}
      </section>

      {!durum.acik && <p className="uyari">{durum.mesaj}</p>}
      {hata && hata !== durum.mesaj && <p className="uyari">{hata}</p>}
      <div className="alt-bosluk" />

      <footer className="sabit-alt">
        <div className="sabit-alt-toplam"><span>Toplam</span><b>{TL(toplam)}</b></div>
        <button type="button" className={`ana-dugme ${durum.acik && sepet.length ? '' : 'pasif'}`} onClick={gonder} disabled={gonderiliyor}>
          {gonderiliyor ? 'Gönderiliyor…' : 'Siparişi gönder'}
        </button>
      </footer>

      <Pencere acik={katListe} kapat={() => setKatListe(false)} baslik="Kat seçin">
        <div className="kat-izgara">
          {KATLAR.map((k) => (
            <button type="button" key={k} className={String(m.kat) === String(k) ? 'on' : ''} onClick={() => { setM((x) => ({ ...x, kat: String(k) })); setKatListe(false); }}>{k}</button>
          ))}
        </div>
      </Pencere>

      {notDuzen && (
        <NotPenceresi
          acik={!!notDuzen}
          kapat={() => setNotDuzen(null)}
          deger={notDuzen.not}
          baslik={`${notDuzen.ad} için not`}
          kaydet={(t) => setSepet((s) => s.map((k) => (k.uid === notDuzen.uid ? { ...k, not: t } : k)))}
        />
      )}
    </div>
  );
}

