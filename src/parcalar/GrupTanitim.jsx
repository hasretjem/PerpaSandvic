import { git } from '../yonlendirme';
import { Ikon, Pencere, fotoYolu } from './parcalar';

const ADIMLAR = [
  { ikon: 'sepet', b: 'Sepeti doldurun.', y: 'Herkes canının çektiğini söylesin, hepsini ekleyin.' },
  { ikon: 'kisiler', b: 'Ödeme aşamasında, Sepetim\'in en üstünde “Birden fazla kişi”ye dokunun.', y: 'Kaç kişiyseniz seçin, isterseniz isimleri de yazın.' },
  { ikon: 'tik', b: 'Her yemeğin altından sahibini seçin.', y: 'Paylaşacaklarınıza “Ortaya” deyin.' },
];

// Ana sayfadaki "Grup siparişi" banner'ına dokununca açılan anlatım
export function GrupTanitim({ acik, kapat, sepetDolu, foto }) {
  // Pencere kapanınca geçmişte bir adım geri gidilir; sayfa değişimi o bitince yapılır
  function basla() {
    let gitti = false;
    const f = () => { if (gitti) return; gitti = true; window.removeEventListener('popstate', f); setTimeout(() => git(sepetDolu ? '/sepet' : '/menu/sicak'), 0); };
    window.addEventListener('popstate', f);
    setTimeout(f, 400);
    kapat();
  }
  return (
    <Pencere acik={acik} kapat={kapat} baslik={'Toplu sipariş mi? O iş bizde\u00a0🙂'} alt={<button type="button" className="ana-dugme gt-dugme" onClick={basla}>Haydi, sofrayı kuralım</button>}>
      <div className="gt">
        {foto && <img className="bg-foto gt-foto" src={fotoYolu(foto)} alt="Kişi kişi ayrılmış üç paket yemek" />}
        <p>Kim ne söylemişti diye kapakları tek tek açmak yok artık.</p>
        <ol>
          {ADIMLAR.map((a, i) => (
            <li key={a.ikon}>
              <span className="gt-ikon"><Ikon ad={a.ikon} boyut={24} renk="#fff" kalinlik={a.ikon === 'tik' ? 3 : 2} /></span>
              <span><b>{i + 1}. {a.b}</b> {a.y}</span>
            </li>
          ))}
        </ol>
        <p className="gt-son">Gerisi bizde. Herkesinkini ayrı ayrı koyarız, kimin ne tuttuğunu da fişe yazarız. 30 yıllık komşunuzuz, sofranızı karıştırmayız.</p>
      </div>
    </Pencere>
  );
}
