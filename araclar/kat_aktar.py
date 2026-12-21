# Kat görsellerini siteye aktarır: webp, küçültülmüş, malzemelerde alt koyulaşma (diz.py ile aynı)
import sys, os, json
import numpy as np
from PIL import Image, ImageChops
KAYNAK, HEDEF, JS = sys.argv[1], sys.argv[2], sys.argv[3]
OLCEK = 0.62
os.makedirs(HEDEF, exist_ok=True)

def alt_koyulas(k, oran=16):
    a = k.getchannel("A"); rgb = k.convert("RGB"); h = k.height
    m = Image.new("L", (1, h))
    for y in range(h): m.putpixel((0, y), int(255 - oran * max(0, (y / h - 0.55) / 0.45)))
    m = m.resize(k.size); rgb = ImageChops.multiply(rgb, Image.merge("RGB", (m, m, m)))
    o = rgb.convert("RGBA"); o.putalpha(a); return o

def ic_bitis(k):
    A = np.asarray(k)[..., 3] > 200
    S = np.asarray(k.convert("RGB").convert("HSV"))[..., 1].astype(float)
    for y in range(int(k.height * 0.15), k.height):
        if A[y].sum() > 100 and S[y][A[y]].mean() > 120:
            return y
    return int(k.height * 0.5)

olcu = {}
toplam = 0
for klasor, onek in (("kesik", "b"), ("kesik-kucuk", "k")):
    for ad in sorted(os.listdir(os.path.join(KAYNAK, klasor))):
        if not ad.endswith(".png"): continue
        isim = ad[:-4]
        if isim.startswith("ekmek-"):
            kucuk = isim.startswith("ekmek-kucuk")
            if (onek == "k") != kucuk: continue
            if klasor == "kesik-kucuk": pass
        k = Image.open(os.path.join(KAYNAK, klasor, ad)).convert("RGBA")
        kayit = {"w": k.width, "h": k.height}
        if isim.endswith("-alt"): kayit["ic"] = ic_bitis(k)
        if not isim.startswith("ekmek-"): k = alt_koyulas(k)
        k2 = k.resize((round(k.width * OLCEK), round(k.height * OLCEK)), Image.LANCZOS)
        dosya = f"{onek}-{isim}.webp" if not isim.startswith("ekmek-") else f"{isim}.webp"
        k2.save(os.path.join(HEDEF, dosya), "WEBP", quality=80, method=6)
        toplam += os.path.getsize(os.path.join(HEDEF, dosya))
        olcu[dosya[:-5]] = kayit
with open(JS, "w") as f:
    f.write("// Otomatik üretildi (araç: kat_aktar.py) — kat görsellerinin asıl ölçüleri (px) ve alt ekmeklerde kesik iç yüzün bittiği satır\n")
    f.write("export const KAT_OLCU = " + json.dumps(olcu, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(olcu), "dosya", toplam // 1024, "KB")
