# Sonradan eklenen katlar (köfte, tavuklar, ton) en altta kalınca ekmeğe otursun: alt kenarı her sütunda kabuğun üst
# kenarını örtecek kadar aşağı kaydırılır (Hasret, 31 Aralık: arada ekmeğin içi bembeyaz görünüyordu).
# katOlcu.js ORTU'ya [kayma px, kalan açık binde] yazar. Kullanım: python3 araclar/ortu_yeni.py
import json
import re
import numpy as np
from PIL import Image

KAT = 'public/sandvic/kat/'
YENI = ['kofte', 'soya-soslu-tavuk', 'tiftik-tavuk', 'ton-baligi', 'misir', 'tatli-biber']
js = open('src/katOlcu.js').read()
olcu = json.loads(re.search(r'KAT_OLCU = (\{.*?\});', js).group(1))
ortu = json.loads(re.search(r'ORTU = (\{.*?\});', js).group(1))
alfa = lambda f: np.asarray(Image.open(f'{KAT}{f}.webp').convert('RGBA'))[..., 3] > 140

for ekmek in ['buyuk-beyaz', 'domatesli', 'kucuk-beyaz', 'kucuk-kepek']:
    ad = f'ekmek-{ekmek}-alt-kabuk'
    o = olcu[ad]
    k = np.asarray(Image.open(f'{KAT}{ad}.webp').convert('RGBA').resize((o['w'], o['h'])))[..., 3] > 140
    ust = np.where(k.any(0), k.argmax(0), 10 ** 6)
    for m in YENI:
        f = ('k-' if 'kucuk' in ekmek else 'b-') + m
        mo = olcu[f]
        a = np.asarray(Image.open(f'{KAT}{f}.webp').convert('RGBA').resize((mo['w'], mo['h'])))[..., 3] > 140
        alt = np.where(a.any(0), mo['h'] - 1 - a[::-1].argmax(0), -1)
        fark = (o['w'] - mo['w']) // 2
        x = np.arange(int(o['w'] * .025), int(o['w'] * .975))
        # katın alt kenarı (kayma 0): ic - 6 - h + alt
        bosluk = ust[x] - (o['ic'] - 6 - mo['h'] + alt[np.clip(x - fark, 0, mo['w'] - 1)])
        kay = int(min(100, np.percentile(bosluk, 99) + 5))
        kalan = int(round(1000 * float((bosluk > kay).mean())))
        ortu[f'{ekmek}|{m}'] = [kay, min(kalan, 12)]
        print(ekmek, m, kay, kalan, int(bosluk.max()))
# d: katın alt kenarı ne kadar eğri (px). İnce peynir bandının üstüne gelen kat bu kadar aşağı iner, altında aralık kalmaz
for f, o in olcu.items():
    if f.startswith('ekmek') or 'g' in o:
        continue
    a = np.asarray(Image.open(f'{KAT}{f}.webp').convert('RGBA').resize((o['w'], o['h'])))[..., 3] > 140
    alt = np.where(a.any(0), a[::-1].argmax(0), o['h'])[int(o['w'] * .04):int(o['w'] * .96)]
    o['d'] = int(np.percentile(alt, 98))
js = re.sub(r'KAT_OLCU = \{.*?\};', lambda _: 'KAT_OLCU = ' + json.dumps(olcu, separators=(',', ':')) + ';', js)
open('src/katOlcu.js', 'w').write(re.sub(r'ORTU = \{.*?\};', lambda _: 'ORTU = ' + json.dumps(ortu, separators=(',', ':'), ensure_ascii=False) + ';', js))
