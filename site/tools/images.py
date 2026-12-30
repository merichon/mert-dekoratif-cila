"""Gorsel uretici: _live/assets -> site/src/img (AVIF+WebP) + manifest.json.
Yalnizca kirpma ve boyutlandirma; renk/ton degisikligi yok. Calistir: python site/tools/images.py"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "_live" / "assets"
OUT = ROOT / "site" / "src" / "img"
OUT.mkdir(parents=True, exist_ok=True)

WIDTHS = [160, 320, 480, 828, 1200, 1600]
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
