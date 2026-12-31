import MalzemeKart from './MalzemeKart';
import MalzemeListesi from './MalzemeListesi';
import { tukendiMi } from '../mantik';
import { TABLET, hipposKutulari, hipposSirala } from '../tablet';

// Kahvaltılık seçimi: Kendi tabağını yap sayfası ve sahanda / omlet / menemen sayfasındaki "Yanına ne alırsınız?"
// Tükenenler listenin sonuna (tablette yerinde kalır: basılı tutunca kart kaymasın)
export default function Kahvaltiliklar({ menu, secim, degis, arti }) {
  const liste = hipposSirala([...(menu?.tabak?.malzemeler || [])], menu, (m) => m.id).map((m, i) => [m, i])
    .sort((x, y) => (!TABLET && tukendiMi(x[0]) - tukendiMi(y[0])) || x[1] - y[1]).map(([m]) => m);
  const kutular = hipposKutulari(liste, menu, (m) => m.id);
  return (
    <MalzemeListesi
      liste={liste} kutular={kutular}
      kart={(m, i) => <MalzemeKart m={m} sira={i} tk={m.key} adet={secim[m.key] || 0} fiyat={m.fiyat} degis={degis} arti={arti} />}
    />
  );
}
// Seçim: en çok 5 adet, sıfıra inen çıkar
export const secimDegis = (s, key, fark) => {
  const yeni = Math.max(0, Math.min(5, (s[key] || 0) + fark));
  const kopya = { ...s, [key]: yeni };
  if (!yeni) delete kopya[key];
  return kopya;
};
