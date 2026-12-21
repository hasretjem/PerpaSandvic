# Kesik katlarda kalan beyaz/açık gri zemin kırpıntılarını siler (havuç, lahana, maydanoz, roka, biber halkaları, zeytin delikleri...)
# Kullanım: python3 -I beyaz_temizle.py <kaynak klasör> <hedef klasör>
import sys, os
import numpy as np
from PIL import Image, ImageFilter
SRC, DST = sys.argv[1], sys.argv[2]
os.makedirs(DST, exist_ok=True)
# malzeme -> (en düşük parlaklık, doygunluk sınırı): daha açık ve daha renksiz olan zemin sayılır
AYAR = {"havuc": (150, 62), "kirmizi-lahana": (140, 44), "maydanoz": (165, 34), "roka": (165, 34),
        "tatli-biber": (180, 26), "kesik-siyah-zeytin": (165, 34), "kesik-yesil-zeytin": (170, 30),
        "karisik-zeytin": (170, 30), "cikolata": (180, 28), "sosis-patates-biber": (185, 26),
        "kivircik": (180, 24), "patates": (190, 20), "salatalik": (190, 18), "tursu": (190, 20)}
for ad, (vmin, smax) in AYAR.items():
    yol = os.path.join(SRC, ad + ".png")
    if not os.path.exists(yol): continue
    im = Image.open(yol).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    rgb = a[..., :3]; v = rgb.max(2); s = v - rgb.min(2)
    skor = np.clip((v - vmin) / 35.0, 0, 1) * np.clip((smax - s) / 12.0, 0, 1)
    alfa = a[..., 3] * (1 - skor)
    # tek tük kalan kırıntıları ve ince haleyi temizle
    am = Image.fromarray(alfa.clip(0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    alfa = np.asarray(am).astype(np.float32)
    # yarı saydam kenarlarda beyaza karışmış rengi ayıkla
    k = np.clip(1 - skor, 0.15, 1)[..., None]
    rgb2 = np.clip((rgb - (1 - k) * 255.0) / k, 0, 255)
    rgb = np.where(skor[..., None] > 0, rgb2, rgb)
    out = np.dstack([rgb, alfa]).astype(np.uint8)
    o = Image.fromarray(out, "RGBA")
    bb = o.getbbox()
    Image.fromarray(out, "RGBA").save(os.path.join(DST, ad + ".png"))
    print(ad, "silinen", round(float((skor > 0.5).sum()) / max(1, float((a[..., 3] > 128).sum())) * 100, 1), "%")
