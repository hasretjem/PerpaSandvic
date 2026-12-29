import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource-variable/figtree';
import '@fontsource/kanit/700-italic.css'; // sandviç sayfasındaki ekmek kartları
import App from './App';
import { tasinaniAl, yeniAdreseGec } from './tasima';
import './stil.css';
import './stil-genis.css';
import './stil-tablet.css';

tasinaniAl();
yeniAdreseGec().then((gecti) => {
  if (!gecti) createRoot(document.getElementById('kok')).render(<App />);
});
