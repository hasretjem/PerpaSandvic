// Tezgah tableti: Hippos (/tezgah) bu siteyi ?tablet=1 ile içinde açar. Ekranlar müşterinin telefonundakiyle aynıdır;
// adres, ödeme ve sipariş gönderme yoktur: sepet Hippos'a gider, sipariş kasaya oradan düşer.
// Menü Hippos'tan hazır gelir; tezgahtar bir ürüne basılı tutunca tükendi olur, saniyesinde burada da görünür.
import { useEffect, useRef, useState } from 'react';
import { hazirSalataFoto, malzemeFotoPaylas } from './api';
import { siteAyarUygula } from './ayarlar';
import { sepetiTazele } from './mantik';
import { geri, gecmisiUnut, git } from './yonlendirme';

const HIPPOS = ['https://hippos.perpasandvic.com', 'https://hippos-sepia.vercel.app'];
const izinli = (k) => HIPPOS.includes(k) || (/^http:\/\/localhost(:\d+)?$/.test(k) && location.hostname === 'localhost');
const kaynak = (() => {
  if (window.parent === window || !new URLSearchParams(location.search).has('tablet')) return null;
  let k = location.ancestorOrigins?.[0] || '';
  if (!k) { try { k = new URL(document.referrer).origin; } catch { /* bilinmiyor */ } }
  return izinli(k) ? k : null;
})();
export const TABLET = !!kaynak;
if (TABLET) document.documentElement.classList.add('tablet');

export const hipposaYolla = (t, veri = {}) => { if (TABLET) window.parent.postMessage({ perpa: 1, t, ...veri }, kaynak); };
// En son girilen bölüm: sipariş ekranındaki "+ Ürün ekle" oraya döner (sandviçten geldiyse sandviç, yemekse yemek…)
const BOLUM = { yap: '/menu/sandvic', tabak: '/menu/kahvalti', salata: '/menu/salata' };
let sonBolum = '/';
const bolumBul = () => {
  const p = location.hash.replace(/^#/, '').split('/').filter(Boolean);
  if (p[0] === 'menu' && p[1]) sonBolum = `/menu/${p[1]}`;
  else if (BOLUM[p[0]]) sonBolum = BOLUM[p[0]];
  else if (!p.length) sonBolum = '/';
};
if (TABLET) { bolumBul(); window.addEventListener('hashchange', bolumBul); }
// Tablette sepet yoktur: ürün eklenince Hippos'un sipariş ekranı açılır (içecek, paket mi burada mı, kasaya gönder)
export const sepeteGit = () => (TABLET ? hipposaYolla('sepeteGit', { yol: sonBolum }) : git('/sepet'));
export const EKLE = TABLET ? 'Siparişe ekle' : 'Sepete ekle';
export const EKLENDI = 'Sepete eklendi';
// Hazır ürün eklenince (ve siparişteki sandviç düzenlenince) tablette sipariş ekranı açılır.
// Kendin yap sayfaları sitedeki gibi aynı ekranda kalır, sipariş üstteki "Siparişi bitir" ile açılır (Hasret, 31 Aralık)
export const eklenince = (don = true) => { if (!TABLET) return; hipposaYolla('sepeteGit', { yol: sonBolum }); if (don) geri(); };
export const kisiAc = () => hipposaYolla('kisi');

// Basılı tutma süresi kasadaki satış ekranıyla aynı: 1 sn
const BASILI = 1000;
function basiliTutmaKur() {
  let z = null;
  let el = null;
  let bas = null;
  let yut = 0;
  const birak = () => { clearTimeout(z); z = null; el?.classList.remove('tk-basili'); el = null; };
  const bas_ = (e) => {
    birak();
    if (e.button) return;
    const h = e.target.closest?.('[data-tk]');
    if (!h || e.target.closest('.sayac, .malzeme-eksi')) return;
    el = h;
    bas = [e.clientX, e.clientY];
    h.classList.add('tk-basili');
    z = setTimeout(() => {
      const [key, secim] = h.dataset.tk.split('|');
      yut = Date.now() + 1500;
      birak();
      navigator.vibrate?.(40);
      hipposaYolla('tukendi', { key, secim: secim || null });
    }, BASILI);
  };
  const oynat = (e) => { if (el && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 14) birak(); };
  // Basılı tutup bırakınca gelen tık ürünü sepete atmasın
  const tik = (e) => { if (Date.now() < yut) { yut = 0; e.preventDefault(); e.stopPropagation(); } };
  const menuYok = (e) => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); };
  const l = [['pointerdown', bas_], ['pointermove', oynat], ['pointerup', birak], ['pointercancel', birak], ['click', tik], ['contextmenu', menuYok]];
  l.forEach(([ad, f]) => document.addEventListener(ad, f, true));
  return () => { birak(); l.forEach(([ad, f]) => document.removeEventListener(ad, f, true)); };
}

export function useTablet({ sepet, setSepet, setMenu, govde, adetDegis }) {
  const [kisi, setKisi] = useState('');
  const [ek, setEk] = useState({ adet: 0, tutar: 0 }); // Hippos'un kendi listesinden eklenenler: sepet sayısına katılır
  const son = useRef({});
  son.current = { setSepet, setMenu, adetDegis };
  const hazir = useRef(false);
  useEffect(() => {
    if (!TABLET) return undefined;
    const f = (e) => {
      if (e.origin !== kaynak || e.source !== window.parent || e.data?.hippos !== 1) return;
      const d = e.data;
      if (d.t === 'menu' && d.menu) {
        const m = hazirSalataFoto(malzemeFotoPaylas(d.menu));
        siteAyarUygula(m.site);
        son.current.setMenu(m);
        son.current.setSepet((s) => sepetiTazele(s, m));
      } else if (d.t === 'baslat') {
        hazir.current = true;
        son.current.setSepet(Array.isArray(d.sepet) ? d.sepet : []);
      } else if (d.t === 'ek') setEk({ adet: d.adet || 0, tutar: d.tutar || 0 });
      else if (d.t === 'adet') son.current.adetDegis(d.uid, d.fark);
      else if (d.t === 'temizle') son.current.setSepet([]);
      else if (d.t === 'kisi') setKisi(String(d.ad || ''));
      else if (d.t === 'git') { gecmisiUnut(); git(d.yol, { degistir: true }); }
    };
    window.addEventListener('message', f);
    const kaldir = basiliTutmaKur();
    hipposaYolla('hazir');
    return () => { window.removeEventListener('message', f); kaldir(); };
  }, []);
  // Hippos kaydettiği sepeti geri vermeden boş sepet yollanmaz (yenilenince sipariş silinmesin)
  useEffect(() => {
    if (hazir.current) hipposaYolla('sepet', { sepet, kalemler: govde(sepet) });
  }, [sepet]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...ek, kisi };
}

// Malzemeler kasadaki satış ekranının sırasıyla (küçük ve büyük tarafın sırası ayrı)
export function hipposSirala(liste, menu, idOf) {
  const s = TABLET && menu?.hipposSira;
  if (!s) return liste;
  const r = (m) => s[idOf(m)] ?? 1e6;
  return [...liste].sort((a, b) => r(a) - r(b));
}

// Kasadaki satış ekranında kaçıncı kutudaysa tablette de o kutuda (dörtlü). Orada ilk iki kutu ekmek / tabaktır,
// burada boş kalır; sitede olmayan malzemenin yeri de boş kalır, arkasındakiler kaymaz. Tamamı boş satır atlanır.
export function hipposKutulari(liste, menu, idOf) {
  const s = TABLET && menu?.hipposSira;
  if (!s) return null;
  let son = Math.max(-1, ...liste.map((m) => s[idOf(m)] ?? -1));
  const yerler = liste.map((m) => s[idOf(m)] ?? (son += 1));
  const satirlar = [...new Set(yerler.map((y) => Math.floor(y / 4)))].sort((a, b) => a - b);
  return yerler.map((y) => ({ gridColumn: (y % 4) + 1, gridRow: satirlar.indexOf(Math.floor(y / 4)) + 1 }));
}
