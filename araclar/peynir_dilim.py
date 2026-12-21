# Kaşar ve çedar katlarını yedekteki asıllarından yeniden üretir (Hasret, 21 Aralık):
# - düz dolgu şeridi yok: yalnız ince dilim bandı + sarkan üçgen uçlar
# - kaşar 4 uç (küçük ekmekte 3), çedar 3 uç (küçükte 2); çedarın uçları kaşarın uçlarının arasına gelir
# - uçlar ekmeğin altından taşmasın diye dikeyde basık (0.68)
import sys, os
import numpy as np
from PIL import Image, ImageFilter
K = sys.argv[1]; os.chdir(K)
BANT, EGIM, BASIK, PER = 46, 1.0, 0.68, 196
KUCUK_W = 586

def maske(H, W, uclar, bant=True):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    tri = np.zeros((H, W), bool)
    for ax, ay in uclar: tri |= (ay + 3 - yy) >= EGIM * np.abs(xx - ax)
    return (yy <= BANT), tri

def yumusak(m):
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255.0

def uret(ad, kayma, uclar):
    O = np.array(Image.open(f"yedek-dolgu/kesik/{ad}.png").convert("RGBA")).astype(np.float32)
    H, W = O.shape[:2]
    S = np.empty_like(O)                       # dilimler 196 px'de bir tekrar ediyor: kaydırıp boşalan ucu bir önceki dilimle doldur
    if kayma:
        S[:, kayma:] = O[:, :W - kayma]
        k2 = kayma + 40  # asıl görselin sol ucu saydam: o kısmı da bir sonraki dilimden al
        S[:, :k2] = O[:, PER - kayma:PER - kayma + k2]
    else: S[:] = O
    bant, tri = maske(H, W, uclar)
    a = np.maximum(O[..., 3] * yumusak(bant), S[..., 3] * yumusak(tri))
    out = S.copy(); out[..., 3] = a
    return out

def kisalt(A, x1):
    B = np.concatenate([A[:, :x1], A[:, x1 + PER:]], axis=1)
    im = Image.fromarray(B.astype(np.uint8), "RGBA")
    return im.resize((KUCUK_W, im.height), Image.LANCZOS)

def bas(im):
    return im.resize((im.width, round(im.height * BASIK)), Image.LANCZOS)

kasar = uret("kasar", 0, [(144, 146), (343, 147), (539, 149), (733, 148)])
cedar = uret("cedar", 98, [(244, 147), (440, 147), (637, 149)])
bas(Image.fromarray(kasar.astype(np.uint8), "RGBA")).save("kesik/kasar.png")
bas(Image.fromarray(cedar.astype(np.uint8), "RGBA")).save("kesik/cedar.png")
bas(kisalt(kasar, 441)).save("kesik-kucuk/kasar.png")   # 3 uç
bas(kisalt(cedar, 539)).save("kesik-kucuk/cedar.png")   # 2 uç, kaşarın uçlarının arasında
for f in ["kesik/kasar.png", "kesik/cedar.png", "kesik-kucuk/kasar.png", "kesik-kucuk/cedar.png"]:
    a = np.array(Image.open(f))[..., 3] > 128; h = a.shape[0]
    xs = np.nonzero(a[int(h * 0.8):].any(axis=0))[0]; g = np.split(xs, np.where(np.diff(xs) > 1)[0] + 1)
    print(f, a.shape, "uçlar", [int((x[0] + x[-1]) / 2) for x in g if len(x)])
