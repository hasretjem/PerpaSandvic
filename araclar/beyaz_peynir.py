# Beyaz peynir katını asıl görselden yeniden keser (Hasret, 21 Aralık: kalıpların arası boş kalmasın):
# - beyaz zemin kesiminde üst yüzleri yenmişti: her kalıp dışbükey kabuğuyla (convex hull) bütün kesilir
# - kalıplar aradaki boşluk kapanacak şekilde yan yana dizilir (büyük ekmekte 3, küçükte 2 kalıp)
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
K = sys.argv[1]; os.chdir(K)
im = Image.open("asil/beyaz-peynir.png").convert("RGB"); A = np.asarray(im).astype(np.int16)
v = A.max(axis=2); s = A.max(axis=2) - A.min(axis=2)
nes = (v < 238) | (s > 14)
# gürültüyü at: yalnız kalıpların olduğu bant
satir = nes.sum(axis=1); ys = np.nonzero(satir > 40)[0]; y0, y1 = ys.min(), ys.max()
nes[:y0 - 2] = False; nes[y1 + 3:] = False
sut = nes[y0:y1].sum(axis=0) > 5; xs = np.nonzero(sut)[0]
gr = [g for g in np.split(xs, np.where(np.diff(xs) > 3)[0] + 1) if len(g) > 60]
print("kalıplar", [(int(g[0]), int(g[-1])) for g in gr], "y", y0, y1)

def kabuk(pts):
    pts = sorted(set(map(tuple, pts)))
    def cr(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

parcalar = []
for g in gr:
    x0, x1 = int(g[0]) - 2, int(g[-1]) + 3
    m = nes[:, x0:x1]
    yy, xx = np.nonzero(m)
    h = kabuk(np.stack([xx, yy], 1).tolist())
    M = Image.new("L", (x1 - x0, im.height), 0); ImageDraw.Draw(M).polygon([tuple(p) for p in h], fill=255)
    M = M.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))
    p = im.crop((x0, 0, x1, im.height)).convert("RGBA"); p.putalpha(M)
    parcalar.append(p.crop((0, y0 - 4, p.width, y1 + 5)))

def diz(ps, w_hedef, ust=16):
    W = sum(p.width for p in ps) - ust * (len(ps) - 1); H = max(p.height for p in ps)
    c = Image.new("RGBA", (W, H), (0, 0, 0, 0)); x = 0
    for p in ps:  # soldaki kalıp sağdakinin biraz arkasında kalsın
        c.alpha_composite(p, (x, H - p.height)); x += p.width - ust
    c = c.crop(c.getbbox())
    olcek = 900 / sum(p.width for p in parcalar)        # asıl üçlünün genişliği 900'e (kes.py ile aynı ölçek)
    yeni_h = round(c.height * olcek)
    return c.resize((w_hedef, yeni_h), Image.LANCZOS)

os.makedirs("yedek-dolgu/kesik", exist_ok=True); os.makedirs("yedek-dolgu/kesik-kucuk", exist_ok=True)
for kl in ("kesik", "kesik-kucuk"):
    hedef = f"yedek-dolgu/{kl}/beyaz-peynir.png"
    if not os.path.exists(hedef): Image.open(f"{kl}/beyaz-peynir.png").save(hedef)
b = diz(parcalar, 900); k = diz(parcalar[:2], 600)
b.save("kesik/beyaz-peynir.png"); k.save("kesik-kucuk/beyaz-peynir.png")
print("büyük", b.size, "küçük", k.size)
