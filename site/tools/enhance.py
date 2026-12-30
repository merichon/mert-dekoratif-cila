# Fotoğraf iyileştirme: ışık dengesi, hafif yerel kontrast, büyütme ve netleştirme.
# Renk tonu değişmez (kanallara aynı kazanç uygulanır) ve yeni ayrıntı uydurulmaz.
# Tek başına: python site/tools/enhance.py <kaynak klasör> <hedef klasör>
import os, sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps


def enhance(im, min_width=1536):
    im = ImageOps.exif_transpose(im).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    lo, hi = np.percentile(lum, [0.5, 99.5])
    # Işık: en koyu ve en açık bölgeleri sınırlı ölçüde aç; sınırlar aşırı düzeltmeyi önler.
    gain = min(1.22, max(1.0, 246.0 / max(hi, 1.0)))
    off = min(lo, 14.0) * 0.6
    a = np.clip((a - off) * gain * (255.0 / (255.0 - off)) if off else a * gain, 0, 255)
    im = Image.fromarray(a.astype(np.uint8))
    w, h = im.size
    if w < min_width:
        s = min(2.0, min_width / w)
        im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    # Yerel kontrast (geniş yarıçap, düşük oran) + kenar netliği; eşik JPEG karıncalanmasını büyütmez.
    im = im.filter(ImageFilter.UnsharpMask(radius=14, percent=14, threshold=0))
    im = im.filter(ImageFilter.UnsharpMask(radius=1.8, percent=75, threshold=3))
    return im


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    for f in sorted(os.listdir(src)):
        if f.lower().endswith((".jpg", ".jpeg", ".png")):
            enhance(Image.open(os.path.join(src, f))).save(os.path.join(dst, os.path.splitext(f)[0] + ".jpg"), "JPEG", quality=92, subsampling=0)
            print(f)
