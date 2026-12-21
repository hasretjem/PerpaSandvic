# Her ekmek + malzeme için: en alta konunca iç yüzü en iyi örttüğü aşağı kayma (px) ve kalan görünen iç yüz (px)
import sys, os, json
import numpy as np
from PIL import Image
K = sys.argv[1]; OLCU = json.loads([l for l in open(sys.argv[2]).read().splitlines() if l.startswith("export const KAT_OLCU")][0].split("=", 1)[1].strip().rstrip(";")); OUT = sys.argv[3]
EK = {"buyuk-beyaz": "kesik", "domatesli": "kesik", "kucuk-beyaz": "kesik-kucuk", "kucuk-kepek": "kesik-kucuk"}
malz = sorted(f[:-4] for f in os.listdir(K + "/kesik") if not f.startswith("ekmek"))
res = {}
for e, kl in EK.items():
    alt = np.asarray(Image.open(f"{K}/{kl}/ekmek-{e}-alt.png").convert("RGBA")); ic = OLCU[f"ekmek-{e}-alt"]["ic"]
    ah, aw = alt.shape[:2]; W = 1000; H = 900; atop = 700 - ah; ax = (W - aw) // 2
    icm = np.zeros((H, W), bool); icm[atop:atop + ic, ax:ax + aw] = alt[:ic, :, 3] > 200
    tot = int(icm.sum())
    for m in malz:
        k = np.asarray(Image.open(f"{K}/{kl}/{m}.png").convert("RGBA")); h, w = k.shape[:2]; x = (W - w) // 2
        A = k[..., 3] > 128
        best = None
        for s in range(0, int(h * 0.7), 2):
            top = atop + ic - 6 - h + s
            kap = np.zeros((H, W), bool); kap[top:top + h, x:x + w] = A
            v = int((icm & ~kap).sum())
            if best is None or v < best[1] - 30: best = (s, v)
        res[f"{'k' if 'kucuk' in e else 'b'}|{e}|{m}"] = [best[0], round(best[1] / tot * 1000)]
json.dump(res, open(OUT, "w"), ensure_ascii=False)
for m in malz:
    print(f"{m:24s}", " ".join(f"{e[:7]}:{res[('k' if 'kucuk' in e else 'b')+'|'+e+'|'+m]}" for e in EK))
