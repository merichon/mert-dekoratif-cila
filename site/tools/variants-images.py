# Örnek sürüm G için yeni fotoğrafları hazırlar: Desktop/mobilyakar foto -> site/variants/img/*.webp + manifest.json
# Kullanım: python site/tools/variants-images.py  (Pillow gerekir)
import json, os, sys
from PIL import Image, ImageOps

SRC = os.path.join(os.path.expanduser("~"), "Desktop", "mobilyakar foto")
OUT = os.path.join(os.path.dirname(__file__), "..", "variants", "img")
W = "WhatsApp Image 2026-12-30 at 20.41."
# ad: (dosya, oran w/h ya da None, kırpma başlangıcı 0..1)
PICKS = {
    "g-acilis":   (W + "25 (1).jpeg", 16 / 9, .22),   # panjur kapaklı banyo dolabı
    "g-acilis-dikey": (W + "25 (1).jpeg", 4 / 5, .0),  # aynı kare, telefon için dikey
    "g-lake":     (W + "32.jpeg", 4 / 3, .32),    # beyaz lake mutfak
    "g-ahsap":    (W + "41 (2).jpeg", 4 / 3, .30),    # high gloss ceviz masa
    "g-boyama":   (W + "45.jpeg", 4 / 3, .38),        # yeşil lake TV ünitesi
    "g-ozel":     (W + "26 (1).jpeg", 4 / 3, .0),         # petrol mavisi patinalı konsol
    "g-mat":      (W + "37.jpeg", 4 / 5, .1),         # kemerli kapaklı dolap
    "g-gloss":    (W + "34.jpeg", 4 / 5, .1),         # high gloss yüzey yakın çekim
    "g-is-konsol": (W + "25 (4).jpeg", 4 / 5, .0),    # ışıklı duvar konsolu
    "g-is-banyo": (W + "25 (3).jpeg", 4 / 5, .0),         # banyo lavabo dolabı
    "g-is-kutuk": (W + "43 (1).jpeg", 4 / 5, .1),     # kütük sehpa
    "g-is-gardirop": (W + "30 (1).jpeg", 4 / 5, .1),  # beyaz lake gardırop
    "g-is-yesil": (W + "45 (1).jpeg", 4 / 5, .1),     # yeşil lake takım
    "g-is-sandalye": (W + "25.jpeg", 4 / 5, .05), # petrol mavisi sandalyeler
    "g-kabin":    (W + "39 (5).jpeg", 4 / 5, .0),     # boya kabininde uygulama
}

os.makedirs(OUT, exist_ok=True)
manifest = {}
for name, (fn, ratio, start) in PICKS.items():
    p = os.path.join(SRC, fn)
    if not os.path.exists(p):
        sys.exit(f"yok: {p}")
    im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
    w, h = im.size
    if ratio:
        if w / h > ratio:
            nw = int(h * ratio); x = int((w - nw) * start); im = im.crop((x, 0, x + nw, h))
        else:
            nh = int(w / ratio); y = min(int(h * start), h - nh); im = im.crop((0, y, w, y + nh))
    w, h = im.size
    widths = [x for x in (480, 768, 960, 1440) if x <= w] or [w]
    if w not in widths and w < 1440:
        widths.append(w)
    for x in widths:
        im.resize((x, round(h * x / w)), Image.LANCZOS).save(os.path.join(OUT, f"{name}-{x}.webp"), "WEBP", quality=80, method=6)
    manifest[name] = {"widths": widths, "w": w, "h": h}
    print(name, w, h, widths)
json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
