import { useEffect, useMemo, useRef, useState } from 'react';
import { TL, sepettekiAdet, sicakHazirMi, tukendiMi } from '../mantik';
import { SITE } from '../ayarlar';
import { git, geri } from '../yonlendirme';
import { Gorsel, Ikon, SepetDugmesi, Sayac, Yukleniyor } from '../parcalar/parcalar';

// Menü: üstte ana kategori şeridi, altında alt kategori hapları. Aşağı kaydırılır.
function ortala(kap) {
  const el = kap?.querySelector('.on');
  if (!kap || !el) return;
  const hedef = el.offsetLeft - (kap.clientWidth - el.offsetWidth) / 2;
  kap.scrollTo({ left: Math.max(0, hedef), behavior: 'smooth' });
}

export default function Menu({ menu, katKey, sepet, ekle, azalt, sepetAdet, sepetTutar, sepeteKoyKalem }) {
  const kategoriler = menu?.kategoriler || [];
  const kat = kategoriler.find((k) => k.key === katKey) || kategoriler[0];
  const [aktifAlt, setAktifAlt] = useState(null);
  const serit = useRef(null);
  const altSerit = useRef(null);
  const bolumler = useRef({});
  const dokunma = useRef(null);

  const sicakBekliyor = kat?.key === 'sicak' && !!menu && !sicakHazirMi(menu);
  const gruplar = useMemo(() => {
    if (!kat || !menu) return [];
    if (kat.key === 'sicak' && !sicakHazirMi(menu)) return [];
    const urunler = menu.urunler.filter((u) => u.kat === kat.key);
    const altlar = kat.altlar?.length ? kat.altlar : [{ key: '_', ad: '' }];
    return altlar
      .map((a) => ({ ...a, urunler: a.key === 'yap' ? [] : urunler
        .filter((u) => (altlar.length === 1 && a.key === '_') || u.alt === a.key)
        // Tükenenler kendi alt kategorisinin sonuna
        .map((u, i) => [u, i]).sort((x, y) => (tukendiMi(x[0]) - tukendiMi(y[0])) || x[1] - y[1]).map(([u]) => u) }))
      .filter((g) => g.key === 'yap' || g.urunler.length > 0);
  }, [kat, menu]);

  // Seçili kategori şeritte görünür olsun (sayfa aşağı-yukarı oynamadan, sadece şerit yana kayar)
  useEffect(() => {
    ortala(serit.current);
    setAktifAlt(gruplar[0]?.key || null);
  }, [kat?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { ortala(altSerit.current); }, [aktifAlt]);

  // Kaydırdıkça hangi alt bölümdeyiz
  useEffect(() => {
    const gozcu = new IntersectionObserver((girdiler) => {
      const gorunen = girdiler.filter((g) => g.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (gorunen) setAktifAlt(gorunen.target.dataset.alt);
    }, { rootMargin: '-150px 0px -60% 0px' });
    Object.values(bolumler.current).forEach((el) => el && gozcu.observe(el));
    return () => gozcu.disconnect();
  }, [gruplar]);

  function altaGit(key) {
    setAktifAlt(key);
    bolumler.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Sağa/sola kaydırarak kategori değiştirme
  function dokunBasla(e) {
    const t = e.touches[0];
    dokunma.current = { x: t.clientX, y: t.clientY };
  }
  function dokunBitir(e) {
    const b = dokunma.current;
    dokunma.current = null;
    if (!b) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - b.x;
    const dy = t.clientY - b.y;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 45) return;
    const i = kategoriler.findIndex((k) => k.key === kat.key);
    const j = dx < 0 ? i + 1 : i - 1;
    if (j >= 0 && j < kategoriler.length) git(`/menu/${kategoriler[j].key}`, { degistir: true });
  }

  return (
    <div className="menu-sayfa">
      <div className="menu-yapiskan">
        <header className="ust-serit">
          <button type="button" className="ust-geri" onClick={geri}><Ikon ad="geri" /> <span>Geri</span></button>
          <h1>Menü</h1>
          <div className="ust-sag" />
        </header>
        <nav className="kat-serit" ref={serit} aria-label="Kategoriler">
          {kategoriler.map((k) => (
            <button type="button" key={k.key} className={k.key === kat?.key ? 'on' : ''} onClick={() => git(`/menu/${k.key}`, { degistir: true })}>{k.ad}</button>
          ))}
        </nav>
        {gruplar.length > 1 && (
          <nav className="alt-serit" ref={altSerit} aria-label="Alt kategoriler">
            {gruplar.map((g) => (
              <button type="button" key={g.key} className={aktifAlt === g.key ? 'on' : ''} onClick={() => altaGit(g.key)}>{g.ad}</button>
            ))}
          </nav>
        )}
      </div>

      <main className="menu-icerik" onTouchStart={dokunBasla} onTouchEnd={dokunBitir}>
        {!menu && <Yukleniyor satir={6} />}
        {gruplar.map((g) => (
          <section key={g.key} className="menu-bolum" data-alt={g.key} ref={(el) => { bolumler.current[g.key] = el; }}>
            {g.ad && <h2>{g.ad}</h2>}
            {g.key === 'yap' ? (
              <YapKarti tabak={kat.key === 'kahvalti'} />
            ) : g.urunler[0]?.tip === 'sandvic' ? (
              <div className="urun-izgara">
                {g.urunler.map((u) => <SandvicKarti key={u.key} u={u} sepet={sepet} />)}
              </div>
            ) : g.urunler[0]?.tip === 'yemek' ? (
              <div className="yemek-liste">
                {g.urunler.map((u) => <YemekSatiri key={u.key} u={u} sepet={sepet} ekle={ekle} azalt={azalt} />)}
              </div>
            ) : (
              <div className="urun-izgara">
                {g.urunler.map((u) => <UrunKarti key={u.key} u={u} sepet={sepet} ekle={ekle} azalt={azalt} />)}
              </div>
            )}
          </section>
        ))}
        {sicakBekliyor && (
          <div className="sicak-bekliyor">
            <span className="sicak-bekliyor-ikon" aria-hidden="true">🍲</span>
            <h2>Bugünün yemekleri hazırlanıyor</h2>
            <p>Saat {SITE.yemekSaati || '10:00'} gibi tekrar bakabilirsiniz :)</p>
            <p className="kucuk">Bu arada sandviç ve kahvaltılarımız hazır.</p>
          </div>
        )}
        {menu && !sicakBekliyor && gruplar.length === 0 && <p className="bos-yazi">Bu kategoride şu an ürün yok.</p>}
        <div className="alt-bosluk" />
      </main>

      <SepetDugmesi adet={sepetAdet} toplam={sepetTutar} />
    </div>
  );
}

function YapKarti({ tabak }) {
  return (
    <button type="button" className={`yap-karti ${tabak ? 'tabak' : ''}`} onClick={() => git(tabak ? '/tabak' : '/yap/buyuk')}>
      <span className="yap-karti-yazi">
        <span className="etiket">Açık büfe</span>
        <b>{tabak ? 'Kendi tabağını yap' : 'Kendi sandviçini yap'}</b>
        <small>{tabak ? 'Peynirden zeytine, dilediğini seç' : 'Ekmeğini seç, istediğin malzemeyi ekle'}</small>
        <span className="yap-karti-dugme">Başla <Ikon ad="sag" boyut={18} /></span>
      </span>
      <span className="yap-karti-ikon"><Ikon ad="sandvic" boyut={42} renk="#FFF4E8" kalinlik={1.7} /></span>
    </button>
  );
}

// Online sandviç kartı: büyük fotoğraf, altında iki ekmek düğmesi. Düğme ürün sayfasını o boy seçili açar.
function SandvicKarti({ u, sepet }) {
  const ac = (boy) => git(`/urun/${encodeURIComponent(u.key)}${boy ? `/${boy}` : ''}`);
  const tk = tukendiMi(u);
  return (
    <div className={`urun-karti sandvic-karti ${tk ? 'tukendi' : ''}`}>
      <button type="button" className="urun-karti-foto" onClick={() => ac(null)} aria-label={`${u.ad} ayrıntısı`}>
        <Gorsel src={u.foto} ad={u.ad} />
      </button>
      <div className="sandvic-karti-alt">
        <button type="button" className="sandvic-karti-yazi" onClick={() => ac(null)}>
          <span className="isim">{u.ad}</span>
          {(u.kisa || u.malzemeler?.length > 0) && <span className="kisa">{u.kisa || <MalzemeYazisi u={u} />}</span>}
        </button>
        {tk ? <div className="tukendi-serit">Tükendi</div> : <div className="ekmek-dugmeleri">
          {[['normal', 'Küçük ekmek'], ['buyuk', 'Büyük ekmek']].filter(([b]) => u.boylar?.[b]).map(([b, ad]) => {
            const adet = sepettekiAdet(sepet, u.key, b);
            return (
              <button type="button" key={b} className={`ekmek-dugme ${adet ? 'dolu' : ''}`} onClick={() => ac(b)}>
                <span>{ad}</span>
                <b>{TL(u.boylar[b].fiyat)}</b>
                {adet > 0 && <i className="ekmek-rozet" key={adet}>{adet}</i>}
              </button>
            );
          })}
        </div>}
      </div>
    </div>
  );
}

function UrunKarti({ u, sepet, ekle: ekleDogrudan, azalt }) {
  const adet = sepettekiAdet(sepet, u.key, 'tam');
  const ekle = (x, p) => (x.secenekler?.length ? git(`/urun/${encodeURIComponent(x.key)}`) : ekleDogrudan(x, p));
  const tk = tukendiMi(u);
  return (
    <div className={`urun-karti ${tk ? 'tukendi' : ''}`}>
      <div className="urun-karti-ust">
        <button type="button" className="urun-karti-foto" onClick={() => git(`/urun/${encodeURIComponent(u.key)}`)} aria-label={`${u.ad} ayrıntısı`}>
          <Gorsel src={u.foto} ad={u.ad} />
        </button>
        <div className="urun-karti-ekle">
          {tk ? <span className="tukendi-etiket">Tükendi</span> : adet > 0
            ? <Sayac adet={adet} onArti={() => ekle(u, 'tam')} onEksi={() => azalt(u.key, 'tam')} />
            : <button type="button" className="arti-dugme" aria-label={`${u.ad} sepete ekle`} onClick={() => ekle(u, 'tam')}><Ikon ad="arti" renk="#fff" kalinlik={2.6} /></button>}
        </div>
      </div>
      <button type="button" className="urun-karti-yazi" onClick={() => git(`/urun/${encodeURIComponent(u.key)}`)}>
        <span className="fiyat">{TL(u.fiyat)}</span>
        <span className="isim">{u.ad}</span>
        {u.kisa && <span className="kisa">{u.kisa}</span>}
      </button>
    </div>
  );
}

function YemekSatiri({ u, sepet, ekle, azalt }) {
  const sandvic = u.tip === 'sandvic';
  const porsiyonlar = sandvic
    ? [['normal', 'Küçük ekmek'], ['buyuk', 'Büyük ekmek']].filter(([b]) => u.boylar?.[b]).map(([b, ad]) => [b, ad, u.boylar[b].fiyat])
    : u.porsiyonlar?.length ? u.porsiyonlar.map((x) => [x.key, x.ad, x.fiyat])
    : u.azFiyat ? [['az', 'Az porsiyon', u.azFiyat], ['tam', 'Tam porsiyon', u.fiyat]] : [['tam', 'Porsiyon', u.fiyat]];
  // Seçenekli ürün (örn. salata ekstraları): ürün sayfası o porsiyon seçili açılır; diğerleri doğrudan eklenir
  const ekleVeyaSor = (p) => (u.secenekler?.length ? git(`/urun/${encodeURIComponent(u.key)}/${p}`) : ekle(u, p));
  const tk = tukendiMi(u);
  return (
    <div className={`yemek-satiri ${tk ? 'tukendi' : ''}`}>
      <button type="button" className="yemek-foto" onClick={() => git(`/urun/${encodeURIComponent(u.key)}`)} aria-label={`${u.ad} ayrıntısı`}>
        <Gorsel src={u.foto} ad={u.ad} />
      </button>
      <div className="yemek-sag">
        <button type="button" className="yemek-isim" onClick={() => git(`/urun/${encodeURIComponent(u.key)}`)}>
          {u.ad}
          {sandvic && (u.kisa || u.malzemeler?.length > 0) && <small className="yemek-kisa">{u.kisa || <MalzemeYazisi u={u} />}</small>}
        </button>
        {tk ? <div className="tukendi-serit">Tükendi</div> : <div className="porsiyonlar">
          {porsiyonlar.map(([p, ad, fiyat]) => {
            const adet = sepettekiAdet(sepet, u.key, p);
            return (
              <div key={p} className={`porsiyon ${adet ? 'secili' : ''}`}>
                {adet > 0 ? (
                  <Sayac adet={adet} onArti={() => ekleVeyaSor(p)} onEksi={() => azalt(u.key, p)} />
                ) : (
                  <button type="button" className="porsiyon-hap" onClick={() => ekleVeyaSor(p)}>
                    <span>{ad}</span>
                    <b>{TL(fiyat)}</b>
                  </button>
                )}
                {adet > 0 && <small className="porsiyon-alt">{ad} · {TL(fiyat)}</small>}
              </div>
            );
          })}
        </div>}
      </div>
    </div>
  );
}

// Kart altındaki malzeme yazısı; küçük ekmekte iki kez konan malzemenin başında kırmızı "2×"
function MalzemeYazisi({ u }) {
  const tekrar = u.haplarBoy?.normal || {};
  return u.malzemeler.map((m, i) => (
    <span key={m}>
      {i > 0 && ', '}
      {tekrar[m] >= 2 && <b className="iki-kat">{tekrar[m]}×</b>}
      {m}
    </span>
  ));
}
