"""Gorsel uretici: -> site/src/img (AVIF+WebP) + manifest.json.
Kaynaklar: _live/assets (eski fotograflar) ve Masaustu'ndeki iyilestirilmis fotograflar (varsa ai-cache surumu).
Yalnizca kirpma ve boyutlandirma; renk/ton degisikligi yok. Calistir: python site/tools/images.py"""
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "_live" / "assets"
OUT = ROOT / "site" / "src" / "img"
OUT.mkdir(parents=True, exist_ok=True)

WIDTHS = [160, 320, 480, 828, 1200, 1440, 1600]
PHOTOS = {
    "ceviz-masa": "ceviz_masa.jpg",
    "mutfak-dolabi": "mutfak_dolabi.jpg",
    "panjur-lake": "agac_lake.jpg",
    "yesil-lake-konsol": "profesyonel_astar.jpg",
    "klasik-kanepe": "klasik_mobilya.jpg",
}
manifest = {}

def save(img, key, widths):
    ratio = img.height / img.width
    made = []
    for w in widths:
        h = round(w * ratio)
        r = img.resize((w, h), Image.LANCZOS)
        r.save(OUT / f"{key}-{w}.webp", "WEBP", quality=72, method=6)
        r.save(OUT / f"{key}-{w}.avif", "AVIF", quality=50, speed=4)
        made.append(w)
    manifest[key] = {"w": made[-1], "h": round(made[-1] * ratio), "widths": made}

for key, fn in PHOTOS.items():
    im = Image.open(SRC / fn).convert("RGB")
    ws = [w for w in WIDTHS if w < im.width]
    if key == "ceviz-masa":
        ws.append(1200)  # schema.json ve OG icin; kaynak 1024 px oldugundan hafif buyutme
    elif im.width not in ws:
        ws.append(im.width)  # kaynak genisligini asma
    ws = sorted(set(ws))
    save(im, key, ws)

# yeni fotograflar: ad -> (dosya numarasi "20.41.<...>", varsa ai-cache anahtari)
ENH = Path.home() / "Desktop" / "mobilyakar foto - iyilestirilmis"
CACHE = ROOT / "site" / "tools" / "ai-cache"
NEW = {
    "beyaz-lake-mutfak": ("32", "g-lake"),
    "high-gloss-ceviz-masa": ("41 (2)", "g-ahsap"),
    "yesil-lake-tv-unitesi": ("45", "g-boyama"),
    "petrol-patina-konsol": ("26 (1)", "g-ozel"),
    "kemerli-lake-dolap": ("37", "g-mat"),
    "high-gloss-damarli-tabla": ("34", "g-gloss"),
    "isikli-duvar-konsolu": ("25 (4)", "g-is-konsol"),
    "lake-banyo-dolabi": ("25 (3)", "g-is-banyo"),
    "kutuk-sehpa": ("43 (1)", "g-is-kutuk"),
    "beyaz-lake-gardirop": ("30 (1)", "g-is-gardirop"),
    "yesil-lake-takim": ("45 (1)", "g-is-yesil"),
    "patinali-sandalye": ("25", "g-is-sandalye"),
    "boya-kabini-uygulama": ("39 (5)", "g-kabin"),
    "boya-kabini-masalar": ("47 (3)", None),
    "beyaz-lake-kose-dolap": ("24", None),
    "beyaz-mutfak-ahsap-tezgah": ("24 (1)", None),
    "koyu-lake-tv-unitesi": ("26 (2)", None),
    "vizon-panjur-dolap": ("25 (1)", None),
    "gri-lake-gardirop": ("36", None),
    "ceviz-tabla-parlak": ("33 (1)", None),
    "ahsap-masa-parlak": ("29 (1)", None),
    "klasik-berjer": ("23", None),
    "siyah-sandalye-iskeleti": ("47 (1)", None),
    "petrol-patina-masa": ("26", None),
    "oymali-klasik-koltuk": ("34 (2)", None),
}
for key, (num, cache) in NEW.items():
    c = CACHE / f"{cache}.png"
    f = c if cache and c.exists() else ENH / f"WhatsApp Image 2026-12-30 at 20.41.{num}.jpg"
    im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
    ws = [w for w in (480, 828, 1200, 1440) if w <= im.width]
    save(im, key, ws)

# ahsap serit: on plandaki masa tablasindan dar bir kirpim
cz = Image.open(SRC / "ceviz_masa.jpg").convert("RGB")
strip = cz.crop((480, 392, 900, 502))
save(strip, "ceviz-masa-serit", [420, 840])

# OG gorseli 1200x630, uzerinde yazi yok
og = cz.crop((0, 100, 1024, 100 + round(1024 * 630 / 1200)))
og.resize((1200, 630), Image.LANCZOS).save(OUT / "og-ceviz-masa.jpg", "JPEG", quality=82, optimize=True, progressive=True)
manifest["og-ceviz-masa"] = {"w": 1200, "h": 630, "file": "og-ceviz-masa.jpg"}

(OUT / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
for p in sorted(OUT.glob("*")):
    print(f"{p.name:32} {p.stat().st_size/1024:7.1f} KB")
