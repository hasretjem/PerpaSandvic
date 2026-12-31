import { useEffect, useState } from 'react';
import { ACILIS, ISLETME, KAPANIS, SITE } from '../ayarlar';
import { TL, eklenebilir, ekmekEklenebilir, kalemEkmekKarti, kalemSatirlari, musaitMi, sepetSorunlari, siparisDurumu } from '../mantik';
import { git } from '../yonlendirme';
import { sepeteGit } from '../tablet';
import { Gorsel, Ikon, Sayac } from './parcalar';

// Bilgisayar görünümünün ortak parçaları: üst şerit, solda kategoriler, sağda hep açık sepet.

// Seçim çerçevesi sadece klavyeyle (Tab) gezilirken görünsün; fareyle kullanırken kartların etrafında çıkmasın
if (typeof document !== 'undefined') {
  const kok = document.documentElement;
  document.addEventListener('keydown', (e) => { if (e.key === 'Tab') kok.classList.add('klavye'); }, true);
  document.addEventListener('pointerdown', () => kok.classList.remove('klavye'), true);
}

export function useDurum() {
  const [, setTik] = useState(0);
  useEffect(() => { const t = setInterval(() => setTik((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  return siparisDurumu(SITE, ACILIS, KAPANIS);
}

function adresYazisi(m) {
  if (m.dis) return m.tabela && m.acikAdres ? `${m.tabela}, ${m.acikAdres}` : null;
  return m.blok && m.kat && m.daire ? `${m.blok} Blok · ${m.kat}. Kat · No ${m.daire}` : null;
}

export function MasaBas({ musteri, gecmis, sepetAdet, sepetTutar, sepetGoster = true, children }) {
  const durum = useDurum();
  return (
    <header className="masa-bas">
      <button type="button" className="masa-logo" onClick={() => git('/')} aria-label={`${ISLETME}, ana sayfa`}>{ISLETME}</button>
      <button type="button" className="masa-adres" onClick={() => sepeteGit()}>
        <Ikon ad="bina" renk="#9E2A2B" boyut={20} />
        <span>{adresYazisi(musteri) || 'Perpa içine teslimat'}</span>
      </button>
      <span className={`masa-durum ${durum.acik ? '' : 'kapali'}`}>{durum.acik ? 'Şu an açığız' : 'Şu an kapalıyız'}</span>
      <span className="masa-bosluk" />
      {gecmis.length > 0 && <button type="button" className="masa-bag" onClick={() => git('/gecmis')}>Siparişlerim</button>}
      {children}
      {sepetGoster && (
        <button type="button" className="masa-sepet-ac" onClick={() => sepeteGit()}>
          <Ikon ad="sepet" renk="#fff" boyut={20} /> Sepetim{sepetAdet > 0 && <b key={sepetAdet}>{TL(sepetTutar)}</b>}
        </button>
      )}
    </header>
  );
}

// Sepette olmayan üç içecek: önce en çok bilinenler, eksik kalırsa menüdeki sıradakiler
const ICECEK_ONCE = [/ayran/i, /^coca-?cola(?!.*zero)/i, /ice tea/i, /gazoz/i];
export function yaninaGider(menu, sepet) {
  const uygun = (menu?.urunler || []).filter((u) => u.kat === 'icecek' && u.foto && !u.secenekler?.length && musaitMi(menu, u)
    && eklenebilir(sepet, u, 'tam') > 0 && !sepet.some((k) => k.key === u.key));
  const secilen = ICECEK_ONCE.map((re) => uygun.find((u) => re.test(u.ad))).filter(Boolean);
  return [...new Set([...secilen, ...uygun])].slice(0, 3);
}

function MasaSepet({ menu, sepet, sepetTutar, ekle, adetDegis }) {
  const durum = useDurum();
  const sorunlar = new Map(sepetSorunlari(sepet, menu).map((x) => [x.uid, x.bos ? 'bos' : x.neden]));
  const icecekler = yaninaGider(menu, sepet);
  return (
    <aside className="masa-sepet" aria-label="Sepetim">
      <h2>Sepetim</h2>
      <div className="masa-sepet-liste">
        {sepet.length === 0 && (
          <div className="masa-sepet-bos">
            <Ikon ad="sepet" boyut={44} renk="#B9B2A9" kalinlik={1.6} />
            <p>Sepetiniz boş.<br />Beğendiğinizi seçin, burada görünsün.</p>
          </div>
        )}
        {sepet.map((k) => {
          const [, ...alt] = kalemSatirlari(k);
          const neden = sorunlar.get(k.uid);
          return (
            <div key={k.uid} className={`masa-kalem ${neden ? 'sorunlu' : ''}`}>
              <div className="masa-kalem-yazi">
                <b>{k.ad}</b>
                {alt.length > 0 && <small>{alt.map((s) => s.trim()).join(' · ')}</small>}
                {neden && <em>{neden === 'bos' ? 'İçine malzeme seçilmedi' : neden === 'tükendi' ? 'Bu ürün tükendi' : `Şu an verilemiyor: ${neden}`}</em>}
                <span>{TL(k.birim * k.adet)}</span>
              </div>
              <Sayac adet={k.adet} artiPasif={ekmekEklenebilir(sepet, menu, kalemEkmekKarti(menu, k)) <= 0} onArti={() => adetDegis(k.uid, 1)} onEksi={() => adetDegis(k.uid, -1)} />
            </div>
          );
        })}
      </div>
      {sepet.length > 0 && icecekler.length > 0 && (
        <div className="masa-yanina">
          <h3>Yanına iyi gider</h3>
          <div>
            {icecekler.map((u) => (
              <button type="button" key={u.key} onClick={() => ekle(u, 'tam')} aria-label={`${u.ad} sepete ekle`}>
                <Gorsel src={u.foto} ad={u.ad} />
                <span>{u.ad.replace(/\s*\(.*?\)\s*$/, '')}</span>
                <b>{TL(u.fiyat)}</b>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="masa-sepet-alt">
        {!durum.acik && <p className="masa-kapali">{durum.mesaj}</p>}
        <div className="masa-toplam"><span>Toplam</span><b>{TL(sepetTutar)}</b></div>
        <button type="button" className="masa-tamamla" disabled={!sepet.length} onClick={() => sepeteGit()}>Siparişi tamamla</button>
      </div>
    </aside>
  );
}

const UC_SUTUN = ['menu', 'urun', 'yap', 'tabak', 'salata'];
function aktifKategori(rota, menu) {
  if (rota.ad === 'menu') return rota.kat || menu?.kategoriler?.[0]?.key;
  if (rota.ad === 'urun') return menu?.urunler.find((u) => u.key === rota.key)?.kat;
  return { yap: 'sandvic', tabak: 'kahvalti', salata: 'salata' }[rota.ad];
}

// Ana sayfa dışındaki ekranların bilgisayardaki çerçevesi. Ekranların kendisi telefondakiyle aynı bileşenlerdir.
export function MasaKabuk({ rota, menu, sepet, sepetAdet, sepetTutar, musteri, gecmis, ekle, adetDegis, children }) {
  const ucSutun = UC_SUTUN.includes(rota.ad);
  const aktif = aktifKategori(rota, menu);
  const kat = menu?.kategoriler.find((k) => k.key === aktif);
  return (
    <div className={`masa ${ucSutun ? 'masa-uc' : 'masa-tek'} masa-s-${rota.ad}`}>
      <MasaBas musteri={musteri} gecmis={gecmis} sepetAdet={sepetAdet} sepetTutar={sepetTutar} sepetGoster={!ucSutun && rota.ad !== 'sepet'} />
      {ucSutun ? (
        <div className="masa-govde">
          <nav className="masa-katlar" aria-label="Kategoriler">
            {(menu?.kategoriler || []).map((k) => (
              <button type="button" key={k.key} className={k.key === aktif ? 'on' : ''} aria-current={k.key === aktif ? 'page' : undefined} onClick={() => git(`/menu/${k.key}`)}>{k.ad}</button>
            ))}
          </nav>
          <div className="masa-orta">
            {rota.ad === 'menu' && kat && <h1 className="masa-baslik">{kat.ad}</h1>}
            {children}
          </div>
          <MasaSepet menu={menu} sepet={sepet} sepetTutar={sepetTutar} ekle={ekle} adetDegis={adetDegis} />
        </div>
      ) : <div className="masa-dar">{children}</div>}
    </div>
  );
}
