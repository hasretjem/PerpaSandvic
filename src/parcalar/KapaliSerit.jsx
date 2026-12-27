import { saatEki } from '../mantik';

// Kapalıyken ana sayfada tek satır koyu şerit (telefon ve bilgisayar): solda "Şu an kapalıyız", sağda ne zaman açılacağı.
// Elle yazılmış mesaj varsa o aynen görünür.
export function KapaliSerit({ durum }) {
  if (durum.acik) return null;
  return (
    <p className={`kapali-serit ${durum.acilacak ? '' : 'uzun'}`} role="status">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></svg>
      {durum.acilacak
        ? <><span>Şu an kapalıyız</span><b>{durum.acilacak.gun} {durum.acilacak.saat}<i>’{saatEki(durum.acilacak.saat)} açığız</i></b></>
        : <span>{durum.mesaj}</span>}
    </p>
  );
}
