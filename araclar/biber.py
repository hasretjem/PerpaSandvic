# Biber katı (Hasret, 21 Aralık): tezgahtaki gibi 3-4 bütün sivri biber, ekmeğin içine boylamasına yatırılmış.
# Biberler Hasret'in tezgah fotoğrafından (referans-tezgah/sivri-biber.jpg) kesilir, yatay çevrilir, yan yana dizilir.
import sys, os, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
K = sys.argv[1]; os.chdir(K)
im = Image.open("referans-tezgah/sivri-biber.jpg").convert("RGB")
h, s, v = [np.asarray(c).astype(np.float32) for c in im.convert("HSV").split()]
hue = h * 360 / 255
yes = ((hue > 55) & (hue < 120) & (s > 85) & (v > 60))
M = Image.fromarray((yes * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))

def parca(tohum, kutu):
    x0, y0, x1, y1 = kutu
    m = M.crop(kutu).copy(); A0 = np.asarray(m) > 128
    ty, tx = tohum[1] - y0, tohum[0] - x0
    yy0, xx0 = np.nonzero(A0); j = np.argmin((yy0 - ty) ** 2 + (xx0 - tx) ** 2)   # tohuma en yakın biber pikseli
    ImageDraw.floodfill(m, (int(xx0[j]), int(yy0[j])), 128)
    a = (np.asarray(m) == 128)
    # lekeleri kapat (kapanış), kenarı biraz içeri al ve yumuşat
    am = Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    # içteki delikleri (koyu lekeler) doldur: dışarıdan erişilemeyen boşluklar maskeye katılır, rengi çevreden alınır
    dis = np.pad((np.asarray(am) < 128) * 255, 1, constant_values=255).astype(np.uint8)
    dis = Image.fromarray(dis).copy(); ImageDraw.floodfill(dis, (0, 0), 128)
    delik = (np.asarray(dis) == 255)[1:-1, 1:-1]
    am = Image.fromarray(np.maximum(np.asarray(am), delik * 255).astype(np.uint8))
    rgb = np.asarray(im.crop(kutu)).astype(np.float32)
    bul = np.asarray(im.crop(kutu).filter(ImageFilter.GaussianBlur(9))).astype(np.float32)
    lek = (np.asarray(Image.fromarray((delik * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0) | (rgb.mean(axis=2) < 70)
    rgb[lek & (np.asarray(am) > 128)] = bul[lek & (np.asarray(am) > 128)]
    p = Image.fromarray(rgb.astype(np.uint8)).convert("RGBA"); p.putalpha(am)
    # ana eksen: maske piksellerinin PCA'sı
    yy, xx = np.nonzero(a); c = np.cov(np.stack([xx, yy]))
    w, V = np.linalg.eigh(c); ex = V[:, np.argmax(w)]
    aci = np.degrees(np.arctan2(ex[1], ex[0]))
    p = p.rotate(aci, resample=Image.BICUBIC, expand=True)
    p = p.crop(p.getbbox())
    # uçlardaki başka biber parçalarını at: kalınlığı ortalamanın çok üstünde olan uç sütunlar
    A = np.asarray(p)[..., 3] > 128; kal = A.sum(axis=0); med = np.median(kal[kal > 0])
    iyi = np.nonzero((kal > 0) & (kal < med * 1.45))[0]
    p = p.crop((int(iyi.min()), 0, int(iyi.max()) + 1, p.height))
    # dikeyde yalnız biberin olduğu bant
    A = np.asarray(p)[..., 3] > 128; satir = np.nonzero(A.sum(axis=1) > 3)[0]
    return p.crop((0, int(satir.min()), p.width, int(satir.max()) + 1))

biberler = [
    parca((760, 575), (530, 500, 1000, 680)),     # üstteki kalın biber
    parca((1020, 1250), (950, 1040, 1100, 1500)),  # sağdaki dik biber
    parca((640, 730), (440, 590, 780, 880)),       # ince kıvrık biber
]
for i, b in enumerate(biberler): print("biber", i, b.size)

def diz(W, sira, olcek):
    H = 120; c = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x = 6
    for j, (i, dy, ayna) in enumerate(sira):
        b = biberler[i]
        b = b.resize((int(b.width * olcek), int(b.height * olcek)), Image.LANCZOS)
        if ayna: b = b.transpose(Image.FLIP_LEFT_RIGHT)
        if x + b.width > W - 6: b = b.resize((W - 6 - x, b.height), Image.LANCZOS)
        c.alpha_composite(b, (x, H - b.height - dy))
        x += b.width - 40
        if x > W - 60: break
    return c.crop(c.getbbox())

os.makedirs("yedek-akma/kesik", exist_ok=True)
for kl in ("kesik", "kesik-kucuk"):
    y = f"yedek-akma/{kl}/tatli-biber.png"
    if not os.path.exists(y): shutil.copy(f"{kl}/tatli-biber.png", y)
b = diz(900, [(0, 6, False), (2, 0, True), (0, 10, True), (2, 2, False)], 0.72); b = b.resize((900, b.height), Image.LANCZOS)
k = diz(600, [(2, 0, False), (0, 6, True), (2, 4, True)], 0.66); k = k.resize((600, k.height), Image.LANCZOS)
b.save("kesik/tatli-biber.png"); k.save("kesik-kucuk/tatli-biber.png")
print("büyük", b.size, "küçük", k.size)
