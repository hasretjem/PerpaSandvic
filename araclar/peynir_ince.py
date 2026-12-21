# Kaşar ve çedar (Hasret, 21 Aralık): ekmeğin içinde kalan düz gövde çok görünüyor.
# Görselin üstündeki düz bant (ilk BANT satır) INCE satıra sıkıştırılır, sarkan uçlar aynen kalır.
import sys, os, shutil
from PIL import Image
K = sys.argv[1]; BANT = 32; INCE = int(sys.argv[2]) if len(sys.argv) > 2 else 13
os.makedirs(os.path.join(K, "yedek-ince"), exist_ok=True)
for klasor in ("kesik", "kesik-kucuk"):
    for ad in ("kasar", "cedar"):
        p = os.path.join(K, klasor, ad + ".png")
        y = os.path.join(K, "yedek-ince", f"{klasor}-{ad}.png")
        if not os.path.exists(y): shutil.copy(p, y)
        im = Image.open(y).convert("RGBA")
        ust = im.crop((0, 0, im.width, BANT)).resize((im.width, INCE), Image.LANCZOS)
        alt = im.crop((0, BANT, im.width, im.height))
        yeni = Image.new("RGBA", (im.width, INCE + alt.height), (0, 0, 0, 0))
        yeni.paste(ust, (0, 0)); yeni.alpha_composite(alt, (0, INCE))
        yeni.save(p); print(klasor, ad, yeni.size)
# Not: sitedeki renkler (krem kaşar) webp'lerde uygulandığı için asıl düzeltme doğrudan
# public/sandvic/kat/{b,k}-{kasar,cedar}.webp üzerinde yapıldı: üst bant 20→8 satır, sarkan uçlar %72 boy.
