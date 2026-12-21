# Kaşar ve çedar katlarında üçgenlerin arkasındaki düz dolgu şeridini siler:
# yalnız üstteki dilim bandı ve sarkan üçgen uçlar kalır (Hasret, 21 Aralık).
import sys, os, shutil
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, sys.argv[1]); os.chdir(sys.argv[1])
import importlib.util
spec = importlib.util.spec_from_file_location("kes_mod", "kes.py")
src = open("kes.py").read().split("for f in sorted")[0]   # yalnız fonksiyonlar
ns = {"__file__": os.path.abspath("kes.py")}; exec(compile(src, "kes.py", "exec"), ns)
kisalt = ns["kisalt"]
BANT = int(sys.argv[2]) if len(sys.argv) > 2 else 55
EGIM = float(sys.argv[3]) if len(sys.argv) > 3 else 0.9
os.makedirs("yedek-dolgu/kesik", exist_ok=True); os.makedirs("yedek-dolgu/kesik-kucuk", exist_ok=True)
for ad in ["kasar", "cedar"]:
    yed = f"yedek-dolgu/kesik/{ad}.png"
    if not os.path.exists(yed):
        shutil.copy(f"kesik/{ad}.png", yed); shutil.copy(f"kesik-kucuk/{ad}.png", f"yedek-dolgu/kesik-kucuk/{ad}.png")
    im = Image.open(yed).convert("RGBA"); a = np.array(im).astype(np.float32)
    H, W = a.shape[:2]; al = a[..., 3] > 128
    # üçgen uçları: alt kısımdaki (y>110) opak sütun grupları, her grubun en alt noktası
    alt = al[110:].any(axis=0); uclar = []; x = 0
    while x < W:
        if alt[x]:
            x0 = x
            while x < W and alt[x]: x += 1
            xs = np.arange(x0, x); ys = [np.nonzero(al[:, c])[0].max() for c in xs]
            i = int(np.argmax(ys)); uclar.append((xs[i], ys[i]))
        else: x += 1
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    keep = (yy <= BANT)
    for ax, ay in uclar:
        keep |= (ay + 3 - yy) >= EGIM * np.abs(xx - ax)
    m = Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    a[..., 3] = a[..., 3] * (np.asarray(m).astype(np.float32) / 255.0)
    yeni = Image.fromarray(a.astype(np.uint8), "RGBA")
    # boyut aynı kalsın: sitedeki yerleşim ölçüleri değişmesin
    yeni.save(f"kesik/{ad}.png")
    kisalt(yeni, int(880 * 600 / 900)).save(f"kesik-kucuk/{ad}.png")
    print(ad, "uçlar", uclar, "boyut", yeni.size)
