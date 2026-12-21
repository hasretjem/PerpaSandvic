# dizim.json'daki her sandviçi asıl katlarla çizip pano yapar; her birinde kesik iç yüz (açık renkli içi) kalıyor mu ölçer
import sys, json, re
import numpy as np
from PIL import Image, ImageDraw
K, J, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
d = json.load(open(J))["out"]
def yol(src, e):
    ad = re.search(r"/kat/(.+)\.webp", src).group(1)
    kucuk = e.startswith("kucuk")
    if ad.endswith("-kabuk"): return f"/tmp/kabuk/{ad}.png"
    if ad.startswith("ekmek-"): return f"{K}/{'kesik-kucuk' if kucuk else 'kesik'}/{ad}.png"
    return f"{K}/{'kesik-kucuk' if ad.startswith('k-') else 'kesik'}/{ad[2:]}.png"
hucre = []
for it in d:
    yuk = it["d"]["yukseklik"]; H = int(yuk) + 30; W = 1000
    c = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    for k in sorted(it["d"]["katlar"], key=lambda k: k["z"]):
        im = Image.open(yol(k["src"], it["e"])).convert("RGBA")
        c.alpha_composite(im, (int(k["x"]), int(H - 10 - k["alt"] - k["h"])))
    ImageDraw.Draw(c).text((10, 4), f'{it["e"]} · {it["ad"]}', fill=(150, 30, 35))
    hucre.append(c.convert("RGB").resize((500, int(H / 2))))
sut = 4; satir = (len(hucre) + sut - 1) // sut; hh = max(h.height for h in hucre)
# ekmeklere göre sütun: her ekmek bir pano
for bi in range(4):
    grup = hucre[bi * 34:(bi + 1) * 34]
    hh = max(h.height for h in grup); p = Image.new("RGB", (500 * 4, hh * ((len(grup) + 3) // 4)), "white")
    for i, h in enumerate(grup): p.paste(h, ((i % 4) * 500, (i // 4) * hh + hh - h.height))
    p.save(f"{OUT}/pano-{bi}.jpg", quality=80)
print("ok")
