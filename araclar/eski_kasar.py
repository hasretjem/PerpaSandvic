# Eski kaşar katı (Hasret, 21 Aralık: tezgahta ince uzun şeritler halinde dilimleniyor):
# kalın kalıp yerine üst üste ince şeritlerden bir bant ve kenardan hafif sarkan eğik şerit uçları.
# Uçlar kaşar ve çedarın uçlarına denk gelmez. Doku: eski kaşar kalıbının kendi görseli.
import sys, os, shutil, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
K = sys.argv[1]; os.chdir(K)
os.makedirs("yedek-dolgu/kesik", exist_ok=True)
y = "yedek-dolgu/kesik/eski-kasar.png"
if not os.path.exists(y): shutil.copy("kesik/eski-kasar.png", y)
blok = Image.open(y).convert("RGBA")           # 900x148
# doku: kalıbın sol yarısının dolgun renkli ön yüzü (ortadaki çatlak hariç), aynalanarak döşenir
parca = np.asarray(blok.crop((30, 16, 420, 46)).convert("RGB").filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32)
parca = np.clip((parca - parca.mean(axis=(0, 1))) * 0.6 + np.array([238, 205, 112]), 0, 255)  # tezgahtaki eski kaşar tonu, daha pürüzsüz
satir = np.concatenate([parca, parca[:, ::-1]] * 3, axis=1)
D = np.concatenate([satir, satir[::-1]] * 6, axis=0)    # ~480 x 2340
BANT = 32

def serit(W, H, x0, x1, y0, kal, kayma, rs):
    """Yatay ince şerit maskesi (uçları hafif eğik kesik)."""
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon([(x0 + kayma, y0), (x1, y0), (x1 - kayma, y0 + kal), (x0, y0 + kal)], fill=255)
    return np.asarray(m).astype(np.float32) / 255

def uc(W, H, x, yb, en, boy, egim):
    """Bandın altından sarkan eğik şerit ucu: paralelkenar, ucu çapraz kesik."""
    m = Image.new("L", (W, H), 0)
    dx = boy * egim
    ImageDraw.Draw(m).polygon([(x - en / 2, yb - 10), (x + en / 2, yb - 10), (x + en / 2 + dx, yb + boy - en * 0.55), (x - en / 2 + dx + en * 0.25, yb + boy)], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(0.9))).astype(np.float32) / 255

def uret(W, uclar, tohum):
    rs = np.random.RandomState(tohum)
    H = BANT + 62
    out = np.zeros((H, W, 4), np.float32)
    def bas(mask, ox, oy, karart=1.0):
        # doku parçasını maskenin olduğu yere koy (üstteki çizilenin üstüne)
        hh, ww = mask.shape
        src = D[oy:oy + hh, ox:ox + ww]
        a = mask[..., None]
        out[..., :3] = out[..., :3] * (1 - a) + src * karart * a
        out[..., 3] = np.maximum(out[..., 3], mask * 255)
    # önce uçlar (bandın arkasında kalsın), sonra bant şeritleri
    for i, x in enumerate(uclar):
        m = uc(W, H, x, BANT, en=rs.uniform(40, 50), boy=rs.uniform(40, 50), egim=rs.choice([-0.22, -0.12, 0.12, 0.22]))
        # kenar çizgisi: maskenin biraz büyüğü koyu
        kenar = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))).astype(np.float32) / 255
        bas(kenar, rs.randint(0, 800), rs.randint(0, 200), 0.90)
        yy = np.arange(H, dtype=np.float32)[:, None]
        g = 1 - 0.16 * np.clip((yy - BANT) / 50, 0, 1)
        bas(m, rs.randint(0, 800), rs.randint(0, 200), 1.0)
        out[..., :3] = np.where(m[..., None] > 0.05, out[..., :3] * g[..., None], out[..., :3])
    # bant: üç ince şerit, hafif kaydırılmış (üstteki en önde)
    for j, (y0, kal) in enumerate([(BANT - 13, 13), (BANT - 24, 13), (2, 14)]):
        x0 = rs.randint(4, 14); x1 = W - rs.randint(4, 14)
        m = serit(W, H, x0, x1, y0, kal, rs.randint(4, 10), rs)
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
        kenar = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))).astype(np.float32) / 255
        bas(kenar, rs.randint(0, 800), rs.randint(0, 200), 0.92)
        bas(m, rs.randint(0, 800), rs.randint(0, 200), 1.0 - 0.04 * j)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")

b = uret(900, [100, 305, 500, 695, 830], 7); b.save("kesik/eski-kasar.png")
k = uret(600, [90, 260, 425, 550], 11); k.save("kesik-kucuk/eski-kasar.png")
print("büyük", b.size, "küçük", k.size, "bant", BANT)
