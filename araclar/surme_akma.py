# Sürülen malzemeler (Hasret, 21 Aralık): her birinin altından farklı bir yerden küçük bir akma sarksın,
# üst üste gelseler de hepsi görünsün. Krem peynir ve kaymağın beyaz zeminle birlikte yenen üst yüzleri de onarılır.
import sys, os, json, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
K = sys.argv[1]; os.chdir(K)
src = open("kes.py").read().split("for f in sorted")[0]
ns = {"__file__": os.path.abspath("kes.py")}; exec(compile(src, "kes.py", "exec"), ns)

# akmaların x yerleri (büyük ekmek, 900 px): hepsi farklı yerde
AKMA = {
    "krem-peynir": [130, 560],
    "kahvaltilik-ezme": [410, 790],
    "amerikan-salatasi": [660],
    "zeytin-ezmesi": [270, 720],
    "bal": [],               # kendi akmaları var (≈200 ve 620)
    "cikolata": [345, 830],
    "kaymak": [75, 480],
}
ONAR = {"krem-peynir", "kaymak"}
os.makedirs("yedek-akma/kesik", exist_ok=True); os.makedirs("yedek-akma/kesik-kucuk", exist_ok=True)

def yedek(kl, ad):
    y = f"yedek-akma/{kl}/{ad}.png"
    if not os.path.exists(y): shutil.copy(f"{kl}/{ad}.png", y)
    return Image.open(y).convert("RGBA")

def onar(ad, k):
    """Asıl görselden renk alır, her sütunda üst ve alt kenar arasını doldurur."""
    im = Image.open(f"asil/{ad}.png").convert("RGB")
    z = ns["zemin_maskesi"](im)
    al = Image.fromarray(((~z) * 255).astype(np.uint8), "L").filter(ImageFilter.MedianFilter(5))
    bb = al.getbbox()
    rgb = im.crop(bb).resize(k.size, Image.LANCZOS)
    A = np.asarray(k)[..., 3] > 100
    H, W = A.shape; m = np.zeros((H, W), bool)
    # üst kenar: sütunların ilk opak satırı, kenar boyunca yumuşatılmış (yenik yerler kapansın)
    ust = np.array([np.argmax(A[:, x]) if A[:, x].any() else H for x in range(W)], float)
    alt = np.array([H - 1 - np.argmax(A[::-1, x]) if A[:, x].any() else -1 for x in range(W)], float)
    dolu = alt >= 0
    from numpy.lib.stride_tricks import sliding_window_view as sw
    p = np.pad(ust, 40, mode="edge"); ust2 = np.percentile(sw(p, 81), 15, axis=1)  # deliklerin üstünü kenar çizgisine indir
    for x in range(W):
        if dolu[x]: m[int(ust2[x]):int(alt[x]) + 1, x] = True
    a = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0)))
    a = np.maximum(a, np.asarray(k)[..., 3])
    out = Image.fromarray(np.dstack([np.asarray(rgb), a]).astype(np.uint8), "RGBA")
    return out

def govde_alt(k):
    A = np.asarray(k)[..., 3] > 128; W = A.shape[1]
    sat = A.sum(axis=1) / W
    return int(np.nonzero(sat > 0.6)[0].max())

def akma_ekle(k, xs, uz=50, gen=36):
    """Gövdenin alt kenarından sarkan damla: malzemenin kendi renginde, yuvarlak hatlı, hafif gölgeli ve parlak."""
    k = k.copy(); K = np.asarray(k).astype(np.float32); A = K[..., 3] > 128; H, W = A.shape
    yeniH = H + uz + 8
    c = Image.new("RGBA", (W, yeniH), (0, 0, 0, 0)); c.alpha_composite(k, (0, 0))
    for x0 in xs:
        sut = A[:, max(0, x0 - 8):x0 + 8].any(axis=1); yb = int(np.nonzero(sut)[0].max()) - 3
        # renk: damlanın çıktığı yerin hemen üstündeki gövde (aykırı parlak/koyu pikseller hariç)
        bolge = K[max(0, yb - 22):yb, max(0, x0 - 30):x0 + 30]; bolge = bolge[bolge[..., 3] > 200][:, :3]
        L = bolge.mean(axis=1); bolge = bolge[(L > np.percentile(L, 20)) & (L < np.percentile(L, 75))]
        renk = np.median(bolge, axis=0)
        r = gen / 2; M = Image.new("L", (W, yeniH), 0); d = ImageDraw.Draw(M)
        sol, sag = [], []
        for t in np.linspace(0, 0.78, 30):
            w = r * (1.45 - 0.85 * np.sin(np.pi * min(t / 0.55, 1) / 2))   # üstte geniş, boyunda incelir
            y = yb - 4 + t * uz
            sol.append((x0 - w, y)); sag.append((x0 + w, y))
        d.polygon(sol + sag[::-1], fill=255)
        br = r * 0.82; by = yb - 4 + uz * 0.80
        d.ellipse([x0 - br, by - br, x0 + br, by + br * 0.95], fill=255)
        M = np.asarray(M.filter(ImageFilter.GaussianBlur(1.3))).astype(np.float32) / 255.0
        yy, xx = np.mgrid[0:yeniH, 0:W].astype(np.float32)
        yan = np.clip(np.abs(xx - x0) / (r * 1.4), 0, 1)
        golge = (0.80 + 0.20 * np.cos(yan * np.pi / 2)) * (1 - 0.15 * np.clip((yy - yb) / uz, 0, 1))
        rgb = renk[None, None, :] * golge[..., None]
        parla = np.exp(-(((xx - (x0 - br * 0.35)) / (br * 0.28)) ** 2 + ((yy - (by - br * 0.35)) / (br * 0.32)) ** 2))
        rgb = rgb + (255 - rgb) * (0.45 * parla[..., None])
        P = np.dstack([np.clip(rgb, 0, 255), M * 255]).astype(np.uint8)
        alt_k = Image.new("RGBA", (W, yeniH), (0, 0, 0, 0)); alt_k.alpha_composite(Image.fromarray(P, "RGBA")); alt_k.alpha_composite(c); c = alt_k
    return c

olcu = {}
for ad, xs in AKMA.items():
    for kl, oran in (("kesik", 1.0), ("kesik-kucuk", None)):
        k = yedek(kl, ad)
        if ad in ONAR: k = onar(ad, k)
        g = govde_alt(k)
        if xs:
            if oran is None:  # küçük ekmek: yerleri genişliğe oranla, akma biraz daha kısa
                oran = k.width / 900
            x2 = [int(x * oran) for x in xs]
            k = akma_ekle(k, x2, uz=46 if kl == "kesik-kucuk" else 50, gen=32 if kl == "kesik-kucuk" else 36)
        k.save(f"{kl}/{ad}.png")
        olcu[f"{'b' if kl == 'kesik' else 'k'}-{ad}"] = {"w": k.width, "h": k.height, "g": g + 1}
        print(kl, ad, k.size, "gövde", g + 1)
json.dump(olcu, open("/tmp/surme_olcu.json", "w"))
