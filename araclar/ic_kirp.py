# Alt ekmeklerin kesik iç yüzünü siler (kabuğun üst kenarı sütun sütun bulunur, yumuşatılır): ekmek-X-alt-kabuk.png
import sys
import numpy as np
from PIL import Image
K, OUT = sys.argv[1], sys.argv[2]
for e, kl in {"buyuk-beyaz": "kesik", "domatesli": "kesik", "kucuk-beyaz": "kesik-kucuk", "kucuk-kepek": "kesik-kucuk"}.items():
    im = Image.open(f"{K}/{kl}/ekmek-{e}-alt.png").convert("RGBA")
    a = np.asarray(im).copy(); S = np.asarray(im.convert("RGB").convert("HSV"))[..., 1].astype(int)
    h, w = S.shape
    ust = np.full(w, -1)
    for x in range(w):
        op = np.where(a[:, x, 3] > 128)[0]
        if not len(op): continue
        y = op.max(); run = 0; son_kabuk = y
        while y >= op.min():
            if S[y, x] < 100: run += 1
            else: run = 0; son_kabuk = y
            if run >= 6: break
            y -= 1
        if run >= 6: ust[x] = son_kabuk
    # kırpılan sütunlar: medyan ile yumuşat, uçlarda kırpılmayan sütunlara yumuşak geçiş
    xs = np.where(ust >= 0)[0]
    sm = ust.astype(float).copy()
    for x in xs:
        win = ust[max(0, x - 12): x + 13]; win = win[win >= 0]
        sm[x] = np.median(win)
    # uçlarda (iç yüz izi bulunamayan sütunlar) en yakın kırpılan sütunun yüksekliğinde kes: ince kabuk çıkıntısı kalmasın
    for x in range(w):
        if ust[x] < 0 and (a[:, x, 3] > 0).any():
            j = xs[np.argmin(np.abs(xs - x))]; sm[x] = sm[j] + 2 * min(abs(j - x), 6)
    ust = np.where(sm >= 0, 1, -1)
    yy = np.arange(h)[:, None]
    kes = np.where(ust[None, :] >= 0, yy < sm[None, :] - 1, False)
    alpha = a[..., 3].astype(float)
    feather = np.where(ust[None, :] >= 0, np.clip((yy - (sm[None, :] - 3)) / 2.0, 0, 1), 1)
    a[..., 3] = (alpha * feather).clip(0, 255).astype(np.uint8)
    Image.fromarray(a).save(f"{OUT}/ekmek-{e}-alt-kabuk.png")
    print(e, len(xs), "sütun kırpıldı; ortalama kabuk üstü", int(sm[xs].mean()) if len(xs) else None)
