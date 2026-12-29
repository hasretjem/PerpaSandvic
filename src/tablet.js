// Tezgah tableti: Hippos (/tezgah) bu siteyi ?tablet=1 ile içinde açar. Ekranlar müşterinin telefonundakiyle aynıdır;
// adres, ödeme ve sipariş gönderme yoktur: sepet Hippos'a gider, sipariş kasaya oradan düşer.
// Menü Hippos'tan hazır gelir; tezgahtar bir ürüne basılı tutunca tükendi olur, saniyesinde burada da görünür.
import { useEffect, useRef, useState } from 'react';
import { hazirSalataFoto, malzemeFotoPaylas } from './api';
import { siteAyarUygula } from './ayarlar';
import { sepetiTazele } from './mantik';
import { git } from './yonlendirme';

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
// Sepet düğmelerinin hepsi buradan geçer: tablette sepet ekranı Hippos'ta
export const sepeteGit = () => (TABLET ? hipposaYolla('sepeteGit') : git('/sepet'));

// Basılı tutma süresi kasadaki satış ekranıyla aynı: 1 sn
const BASILI = 1000;
function basiliTutmaKur(acikMi) {
  let z = null;
  let el = null;
  let bas = null;
  let yut = 0;
  const birak = () => { clearTimeout(z); z = null; el?.classList.remove('tk-basili'); el = null; };
  const bas_ = (e) => {
    birak();
    hipposaYolla('dokundu');
    if (!acikMi() || e.button) return;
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
  const [ek, setEk] = useState({ adet: 0, tutar: 0 }); // Hippos'un kendi listesinden eklenenler: sepet sayısına katılır
  const tezgahtar = useRef(false);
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
      } else if (d.t === 'kip') {
        tezgahtar.current = !!d.tezgahtar;
        document.documentElement.classList.toggle('tablet-tezgahtar', !!d.tezgahtar);
      } else if (d.t === 'ek') setEk({ adet: d.adet || 0, tutar: d.tutar || 0 });
      else if (d.t === 'adet') son.current.adetDegis(d.uid, d.fark);
      else if (d.t === 'temizle') son.current.setSepet([]);
      else if (d.t === 'git') git(d.yol, { degistir: true });
    };
    window.addEventListener('message', f);
    const kaldir = basiliTutmaKur(() => tezgahtar.current);
    hipposaYolla('hazir');
    return () => { window.removeEventListener('message', f); kaldir(); };
  }, []);
  // Hippos kaydettiği sepeti geri vermeden boş sepet yollanmaz (yenilenince sipariş silinmesin)
  useEffect(() => {
    if (hazir.current) hipposaYolla('sepet', { sepet, kalemler: govde(sepet) });
  }, [sepet]); // eslint-disable-line react-hooks/exhaustive-deps
  return ek;
}

// Malzemeler kasadaki satış ekranının sırasıyla (küçük ve büyük tarafın sırası ayrı)
export function hipposSirala(liste, menu, idOf) {
  const s = TABLET && menu?.hipposSira;
  if (!s) return liste;
  const r = (m) => s[idOf(m)] ?? 1e6;
  return [...liste].sort((a, b) => r(a) - r(b));
}

// Logo yerine duran ad: tezgahtar basılı tutunca Hippos şifre ekranını açar
export function adBasili() {
  let z = null;
  const birak = () => clearTimeout(z);
  return { onPointerDown: () => { birak(); z = setTimeout(() => hipposaYolla('sifre'), 700); }, onPointerUp: birak, onPointerLeave: birak, onPointerCancel: birak };
}
