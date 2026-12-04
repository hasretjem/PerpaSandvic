// Sitenin tek ayar dosyası. Supabase değerleri herkese açık (tarayıcıda görünen) bilgilerdir.
export const SUPABASE_URL = 'https://vbammudduwqspiwxwudn.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_U4oYzn_pN5JSiYdr9-yd7A_-Jqzn2H2';

// Siparişlerin WhatsApp'tan iletileceği numara (başında + ve boşluk olmadan)
export const WHATSAPP_NO = '905510086248';

export const ISLETME = 'Perpa Sandviç';
export const ACILIS = '08:00';
export const KAPANIS = '17:00';

export const KATLAR = Array.from({ length: 13 }, (_, i) => i + 1);

export const ODEMELER = [
  { id: 'nakit', ad: 'Nakit', kisa: '₺', bg: '#E9F7EE', fg: '#146C3A' },
  { id: 'kart', ad: 'Kredi kartı', kisa: 'KART', bg: '#E8EEF9', fg: '#1E3A8A' },
  { id: 'pluxee', ad: 'Pluxee (Sodexo)', kisa: 'PLX', bg: '#EEF0FF', fg: '#2E2A8C' },
  { id: 'multinet', ad: 'Multinet', kisa: 'MN', bg: '#FFF1E6', fg: '#9A3412' },
  { id: 'edenred', ad: 'Edenred (Ticket)', kisa: 'ED', bg: '#FDECEC', fg: '#B42318' },
  { id: 'setcard', ad: 'Setcard', kisa: 'SET', bg: '#ECF6FA', fg: '#0B5A73' },
  { id: 'metropol', ad: 'Metropol', kisa: 'MTR', bg: '#F3EDF9', fg: '#5B2A86' },
  { id: 'tokenflex', ad: 'Tokenflex', kisa: 'TF', bg: '#EEF6EC', fg: '#2F5D1F' },
];
