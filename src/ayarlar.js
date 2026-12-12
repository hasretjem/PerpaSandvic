// Sitenin tek ayar dosyası. Supabase değerleri herkese açık (tarayıcıda görünen) bilgilerdir.
export const SUPABASE_URL = 'https://vbammudduwqspiwxwudn.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_U4oYzn_pN5JSiYdr9-yd7A_-Jqzn2H2';

// Siparişlerin WhatsApp'tan iletileceği numara (başında + ve boşluk olmadan)
export let WHATSAPP_NO = '905510086248';

export const ISLETME = 'Perpa Sandviç';
export let ACILIS = '08:00';
export let KAPANIS = '17:00';

export const KATLAR = Array.from({ length: 13 }, (_, i) => i + 1);

const TUM_ODEMELER = [
  { id: 'nakit', ad: 'Nakit', kisa: '₺', bg: '#E9F7EE', fg: '#146C3A' },
  { id: 'kart', ad: 'Kredi kartı', kisa: 'KART', bg: '#E8EEF9', fg: '#1E3A8A' },
  { id: 'pluxee', ad: 'Pluxee (Sodexo)', kisa: 'PLX', bg: '#EEF0FF', fg: '#2E2A8C' },
  { id: 'multinet', ad: 'Multinet', kisa: 'MN', bg: '#FFF1E6', fg: '#9A3412' },
  { id: 'edenred', ad: 'Edenred (Ticket)', kisa: 'ED', bg: '#FDECEC', fg: '#B42318' },
  { id: 'setcard', ad: 'Setcard', kisa: 'SET', bg: '#ECF6FA', fg: '#0B5A73' },
  { id: 'metropol', ad: 'Metropol', kisa: 'MTR', bg: '#F3EDF9', fg: '#5B2A86' },
  { id: 'tokenflex', ad: 'Tokenflex', kisa: 'TF', bg: '#EEF6EC', fg: '#2F5D1F' },
];
export let ODEMELER = TUM_ODEMELER;

// Hippos › Web Menü › Site ayarları'ndan gelen değerler (menüyle birlikte yayınlanır)
export let SITE = { siparisAcik: true, kapaliMesaj: '', bannerGunun: true, bannerYap: true, bannerTabak: true, bannerMetin: '', yemekSaati: '10:00',
  oneCikan: [{ bas: '08:00', kat: 'kahvalti' }, { bas: '11:00', kat: 'sicak', yedek: 'sandvic' }, { bas: '15:00', kat: 'sandvic' }],
  serit: 'icecek' };
export function siteAyarUygula(s) {
  if (!s) return;
  if (s.acilis) ACILIS = s.acilis;
  if (s.kapanis) KAPANIS = s.kapanis;
  if (/^\d{10,15}$/.test(s.whatsapp || '')) WHATSAPP_NO = s.whatsapp;
  if (Array.isArray(s.odemeler) && s.odemeler.length) {
    const l = TUM_ODEMELER.filter((o) => s.odemeler.includes(o.id));
    if (l.length) ODEMELER = l;
  }
  SITE = { ...SITE, ...s };
}
