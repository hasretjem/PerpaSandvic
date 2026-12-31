# Bal Kaymak kart görseli: üst ekmekler aşağı indirilir, görünen kaymak yarıya iner (Hasret, 31 Aralık).
# Kullanım: python3 araclar/bal_kaymak_ince.py eski.webp yeni.webp
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

im = Image.open(sys.argv[1]).convert('RGB')
G, Y = im.size


def indir(im, kenar, kay, x0, x1, g0, g1, ust=0):
    """kenar: üst parçanın alt çizgisi. Çizginin üstündeki her şey kay px aşağı iner, altında ince temas gölgesi kalır."""
    k = 4
    m = Image.new('L', (G * k, Y * k), 0)
    ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in [(x0, ust), *kenar, (x1, ust)]], fill=255)
    m = m.resize((G, Y), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    a = np.asarray(im, float)
    ma = np.asarray(m, float)[..., None] / 255
    kayik = np.roll(a, kay, 0); kayik[:kay] = a[:1]
    mk = np.roll(ma, kay, 0); mk[:kay] = ma[:1]
    # gölge yalnız dolgunun / ekmeğin üstüne düşer, beyaz zemine değil
    g = np.asarray(Image.fromarray((np.roll(mk[..., 0], 5, 0) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(4)), float)[..., None] / 255
    ic = np.zeros((Y, G, 1)); ic[:, g0:g1] = 1
    ic = np.asarray(Image.fromarray((ic[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)), float)[..., None] / 255
    alt = a * (1 - g * ic * np.array([.34, .42, .52]))
    return Image.fromarray(np.clip(kayik * mk + alt * (1 - mk), 0, 255).astype('uint8'))


# küçük sandviç (üstteki)
KK = [(405, 222), (445, 237), (500, 253), (547, 250), (587, 254), (613, 260), (677, 272), (697, 274), (767, 292), (853, 317), (885, 328)]
im = indir(im, KK, 42, 405, 885, 462, 836)
# büyük sandviç (alttaki); üstündeki küçük sandviç de onunla iner
BK = [(0, 543), (226, 543), (300, 548), (400, 551), (520, 553), (610, 555), (700, 557), (800, 558), (900, 559), (972, 558), (1200, 558)]
im = indir(im, BK, 56, 0, 1200, 250, 950)
# ekmeğin iki yanındaki zemin: kaymanın bıraktığı ton farkı yumuşatılır
a = np.asarray(im, float); b = np.asarray(im.filter(ImageFilter.GaussianBlur(22)), float)
z = Image.new('L', (G, Y), 0); d = ImageDraw.Draw(z); d.rectangle([0, 560, 196, 660], fill=255); d.rectangle([1004, 560, G, 660], fill=255)
z = np.asarray(z.filter(ImageFilter.GaussianBlur(10)), float)[..., None] / 255
im = Image.fromarray((b * z + a * (1 - z)).astype('uint8'))
# sandviç karede yine ortada dursun
a = np.asarray(im); n = 46
im = Image.fromarray(np.concatenate([a[n:], np.repeat(a[-1:], n, 0)]))
im.save(sys.argv[2], quality=92, method=6)
