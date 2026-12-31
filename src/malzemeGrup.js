// Malzeme bölümleri: kendin yap sandviç, kahvaltı tabağı ve "Yanına ne alırsınız?" listelerinin üstündeki düğmeler (Hasret, 31 Aralık).
// Ada göre; ilk eşleşen kazanır (zeytin ezmesi zeytinden, sosis-patates patatesten önce).
const KURAL = [
  ['surme', /ezme|krem\s*peynir|amerikan|labne|tahin|humus|tereya|(^|\s)sos(\s|$)|kahvalt[ıi]l[ıi]k/],
  ['tatli', /(^|\s)bal(\s|$)|kaymak|[çc]ikolata|[çc]okokrem|helva|re[çc]el|pekmez|nutella|marmelat/],
  ['peynir', /peynir|ka[şs]ar|[çc]edd?ar|cheddar|mozzarella|(^|\s)lor(\s|$)|tulum|ezine|hellim/],
  ['et', /jambon|salam|sosis|sucuk|kavurma|past[ıi]rma|f[üu]me|hindi|tavuk|bal[ıi][ğg]|k[öo]fte|yumurta|[şs][ıi]n[ıi]t/],
  ['sebze', /zeytin|domates|salatal[ıi]k|biber|havu[çc]|lahana|tur[şs]u|k[ıi]v[ıi]rc[ıi]k|marul|roka|maydanoz|m[ıi]s[ıi]r|so[ğg]an|patates|patl[ıi]can|mantar|nane|avokado|ye[şs]illik|dereotu/],
];
const HIPPOS = { surulebilir: 'surme', tatli: 'tatli', peynir: 'peynir', sarkuteri: 'et', yumurta: 'et', zeytin: 'sebze' };
const SIRA = ['sebze', 'peynir', 'et', 'surme', 'tatli', 'diger'];
const AD = { sebze: 'Sebzeler', peynir: 'Peynirler', et: 'Etler', surme: 'Sürmeliler', tatli: 'Tatlılar', diger: 'Diğer' };

export function malzemeGrubu(m) {
  const ad = String(m?.ad || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
  return KURAL.find(([, re]) => re.test(ad))?.[0] || HIPPOS[m?.grup] || 'diger';
}
// Listeyi bölümlere ayırır; bölüm içinde gelen sıra korunur, boş bölüm çıkmaz
export function malzemeBolumleri(liste) {
  return SIRA.map((key) => {
    const uyeler = liste.filter((m) => malzemeGrubu(m) === key);
    const ad = key === 'et' && uyeler.some((m) => /yumurta/i.test(m.ad)) ? 'Et, Yumurta' : AD[key];
    return { key, ad, uyeler };
  }).filter((b) => b.uyeler.length);
}
