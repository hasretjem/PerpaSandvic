# Eski kaşar katı (Hasret, 21 Aralık; Yemeksepeti'deki Esnaf İşi fotoğrafları gibi):
# düz, kalınca, sarı eski kaşar dilimleri; üç dilim hafif bindirmeli ve hafif eğik, uçları az çıkık.
# Doku: eski kaşar kalıbının kendi görseli (yedek-dolgu/kesik/eski-kasar.png).
import sys, os, shutil
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
K = sys.argv[1]; os.chdir(K)
y = "yedek-dolgu/kesik/eski-kasar.png"
blok = Image.open(y).convert("RGBA")            # 900x148, ortasında çatlak (x≈447)
# Kalıbın saydam köşeleri RGB'ye çevrilince siyah çıkıyordu (sol uçtaki koyu leke): saydam yerler kaşar rengiyle dolsun
_b = np.asarray(blok).astype(np.float32); _op = _b[..., 3] > 200
_renk = np.median(_b[_op][:, :3], axis=0)
_b[~_op, :3] = _renk; _b[..., 3] = 255
blok = Image.fromarray(_b.astype(np.uint8), "RGBA")
KAL = 38

def dilim(x0, x1, en, seed):
    """Kalıbın ön yüzünden ince, düz bir dilim: üst kenarı açık (kesik yüzey), alt kenarı hafif gölgeli."""
    rs = np.random.RandomState(seed)
    p = blok.crop((x0, 14, x1, 74)).convert("RGB")
    p = ImageEnhance.Color(p).enhance(1.12)
    p = p.resize((en, KAL), Image.LANCZOS)
    a = np.asarray(p).astype(np.float32)
    yy = np.arange(KAL, dtype=np.float32)[:, None]
    a = a * (1.06 - 0.16 * (yy / KAL))[..., None]                      # üst açık, alt koyu
    a[:3] = a[:3] * 0.6 + np.array([250, 232, 150]) * 0.4                 # üst kenar ışığı
    a[-2:] *= 0.8
    al = np.full((KAL, en), 255, np.float32)
    # uçlar: bıçakla kesilmiş gibi hafif eğik
    for xx, yon in ((0, 1), (en - 1, -1)):
        kay = rs.randint(3, 9)
        for r in range(KAL):
            k = int(kay * (r / KAL if rs.rand() > -1 else 1))
            if yon == 1: al[r, :k] = 0
            else: al[r, en - k:] = 0
    im = Image.fromarray(np.dstack([np.clip(a, 0, 255), al]).astype(np.uint8), "RGBA")
    return im

def diz(W, parcalar):
    H = KAL + 26
    c = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for (x, yy, en, aci, x0, x1, seed) in parcalar:
        d = dilim(x0, x1, en, seed).rotate(aci, resample=Image.BICUBIC, expand=True)
        g = Image.new("RGBA", d.size, (40, 25, 0, 0)); ga = d.getchannel("A").filter(ImageFilter.GaussianBlur(2)).point(lambda v: int(v * 0.35))
        g.putalpha(ga)
        golge = Image.new("RGBA", (W, H), (0, 0, 0, 0)); golge.alpha_composite(g, (x + 2, yy + 3))
        # gölge yalnız alttaki dilimin üstüne düşsün: dilimlerin dışında (sol uçta) koyu leke kalmasın (Hasret, 21 Aralık)
        ga2 = np.minimum(np.asarray(golge.getchannel("A")), np.asarray(c.getchannel("A")))
        golge.putalpha(Image.fromarray(ga2.astype(np.uint8)))
        c.alpha_composite(golge)
        c.alpha_composite(d, (x, yy))
    c = c.filter(ImageFilter.SMOOTH) if False else c
    return c.crop(c.getbbox())

os.makedirs("yedek-dolgu/kesik-kucuk", exist_ok=True)
# Dilimler aynı hizada ve düz: altları bir çizgide, alttaki kata boşluksuz otursun (Hasret, 21 Aralık)
b = diz(900, [(0, 6, 330, 0.0, 20, 420, 3), (300, 6, 330, 0.0, 470, 880, 5), (575, 6, 325, 0.0, 30, 400, 7)])
k = diz(600, [(0, 6, 320, 0.0, 20, 420, 3), (280, 6, 320, 0.0, 470, 880, 5)])
b.save("kesik/eski-kasar.png"); k.save("kesik-kucuk/eski-kasar.png")
print("büyük", b.size, "küçük", k.size)
