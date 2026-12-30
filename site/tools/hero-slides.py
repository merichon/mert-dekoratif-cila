# Geniş ekran açılışı için yatay (16:9) vitrin kareleri üretir: site/src/media/acilis-N-{1280,1920}.webp
# Açılış bir vitrin olduğu için burada fotoğraflar düzeltilir: dikleştirme (dönme + perspektif), yapay zekâ
# destekli büyütme (ai_enhance.py), ortak ışık/kontrast ayarı ve küçük leke silme. Portföydeki fotoğraflara
# bu işlemler UYGULANMAZ; orada işin gerçek hali durur.
# Kullanım (ekran kartı ortamıyla): python site/tools/hero-slides.py [--onizleme klasör]
import os, sys
import numpy as np
import cv2
from PIL import Image, ImageOps

sys.path.insert(0, os.path.dirname(__file__))
from enhance import enhance
import ai_enhance

SRC = os.path.join(os.path.expanduser("~"), "Desktop", "mobilyakar foto")
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "media")
W = "WhatsApp Image 2026-12-30 at 20.41."
# dosya, kadraj merkezi (x, y) 0..1, yakınlaştırma (1 = en geniş 16:9), silinecek alanlar (x0, y0, x1, y1) 0..1
SLIDES = [
    dict(file=W + "25 (3).jpeg", cx=0.50, cy=0.42, zoom=1.0),  # 20: banyo lavabo dolabı
    dict(file=W + "34.jpeg", cx=0.50, cy=0.50, zoom=1.0),  # 52: high gloss ahşap yüzey, yakın
    dict(file=W + "32.jpeg", cx=0.50, cy=0.42, zoom=1.0),  # 47: beyaz lake mutfak
    dict(file=W + "25 (5).jpeg", cx=0.50, cy=0.55, zoom=1.0),  # 22: ışıklı duvar konsolu
    dict(file=W + "25 (1).jpeg", cx=0.50, cy=0.40, zoom=1.0),  # 18: panjur kapaklı dolap
    dict(file=W + "41 (2).jpeg", cx=0.50, cy=0.55, zoom=1.0),  # 68: high gloss ceviz masa
    dict(file=W + "30 (1).jpeg", cx=0.50, cy=0.50, zoom=1.0),  # 38: beyaz lake gardırop
    dict(file=W + "26 (2).jpeg", cx=0.50, cy=0.62, zoom=1.0),  # 25: koyu lake TV ünitesi
    dict(file=W + "37.jpeg", cx=0.50, cy=0.45, zoom=1.0),  # 58: kemerli lake dolap
    dict(file=W + "33 (1).jpeg", cx=0.50, cy=0.50, zoom=1.0),  # 48: parlak masa tablası
]


def segments(gray):
    edges = cv2.Canny(gray, 60, 160)
    h, w = gray.shape
    lines = cv2.HoughLinesP(edges, 1, np.pi / 360, threshold=90, minLineLength=int(min(h, w) * .14), maxLineGap=8)
    return [] if lines is None else np.asarray(lines).reshape(-1, 4).tolist()


def vertical_fit(gray):
    """Dikeye yakın çizgilerin eğimi: dx/dy = a + b * (x - cx). a dönme, b perspektif (yakınsama)."""
    h, w = gray.shape
    xs, ss, ws = [], [], []
    for x1, y1, x2, y2 in segments(gray):
        dy = float(y2) - float(y1)
        if abs(dy) < 1:
            continue
        s = (float(x2) - float(x1)) / dy
        if abs(s) > .22:
            continue
        xs.append((x1 + x2) / 2 - w / 2); ss.append(s); ws.append(abs(dy))
    if len(xs) < 6:
        return 0.0, 0.0
    xs, ss, ws = (np.array(v, dtype=np.float64) for v in (xs, ss, ws))
    a = float(np.average(ss, weights=ws))
    b = 0.0
    if np.ptp(xs) > w * .35:
        A = np.vstack([np.ones_like(xs), xs]).T * np.sqrt(ws)[:, None]
        a, b = [float(v) for v in np.linalg.lstsq(A, ss * np.sqrt(ws), rcond=None)[0]]
    return float(np.clip(a, -.12, .12)), float(np.clip(b, -.00012, .00012))


def straighten(img):
    """Önce dönmeyi, sonra dikey yakınsamayı düzeltir; boş kalan kenarlar için geçerli alan maskesi döndürür."""
    h, w = img.shape[:2]
    mask = np.full((h, w), 255, np.uint8)
    a, _ = vertical_fit(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
    M = cv2.getRotationMatrix2D((w / 2, h / 2), -np.degrees(np.arctan(a)), 1.0)
    img = cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
    mask = cv2.warpAffine(mask, M, (w, h), flags=cv2.INTER_NEAREST)
    a2, b = vertical_fit(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
    sl, sr = a2 + b * (-w / 2), a2 + b * (w / 2)
    src = np.float32([[sl * (-h / 2), 0], [w + sr * (-h / 2), 0], [w + sr * (h / 2), h], [sl * (h / 2), h]])
    dst = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    H = cv2.getPerspectiveTransform(src, dst)
    img = cv2.warpPerspective(img, H, (w, h), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
    mask = cv2.warpPerspective(mask, H, (w, h), flags=cv2.INTER_NEAREST)
    return img, mask, (a, a2, b)


def crop169(img, mask, cx, cy, zoom):
    """Geçerli alanın içinde kalan en büyük 16:9 kadraj (zoom ile daraltılır)."""
    h, w = img.shape[:2]
    cw = min(w, h * 16 / 9) / zoom
    for _ in range(60):
        ch = cw * 9 / 16
        x0 = int(np.clip(cx * w - cw / 2, 0, w - cw)); y0 = int(np.clip(cy * h - ch / 2, 0, h - ch))
        x1, y1 = int(x0 + cw), int(y0 + ch)
        if mask[y0:y1, x0:x1].min() == 255:
            break
        cw *= .985
    return img[y0:y1, x0:x1]


def grade(img):
    """Ortak görünüm: hafif S eğrisi ve doygunluk; renk tonu kaymaz."""
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0] / 255
    lo, hi = np.percentile(L, [.5, 99.7])
    L = np.clip((L - lo * .6) / max(hi - lo * .6, .5), 0, 1)
    L = np.clip(L - .045 * np.sin(L * 2 * np.pi), 0, 1)  # S eğrisi: gölgeler biraz koyu, ışıklar biraz açık
    lab[..., 0] = L * 255
    lab[..., 1:] = (lab[..., 1:] - 128) * 1.06 + 128
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def make(slide):
    raw = ImageOps.exif_transpose(Image.open(os.path.join(SRC, slide["file"]))).convert("RGB")
    big = ai_enhance.ai_hybrid(raw, ai_weight=.75) if raw.width < 2400 and ai_enhance.available() else enhance(raw, min_width=1920)
    img = cv2.cvtColor(np.asarray(big), cv2.COLOR_RGB2BGR)
    h, w = img.shape[:2]
    if slide.get("erase"):
        m = np.zeros((h, w), np.uint8)
        for x0, y0, x1, y1 in slide["erase"]:
            m[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = 255
        img = cv2.inpaint(img, m, 9, cv2.INPAINT_TELEA)
    img, mask, fit = straighten(img)
    img = grade(crop169(img, mask, slide["cx"], slide["cy"], slide["zoom"]))
    return Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB)), fit, raw


if __name__ == "__main__":
    preview = sys.argv[sys.argv.index("--onizleme") + 1] if "--onizleme" in sys.argv else None
    out = preview or OUT
    os.makedirs(out, exist_ok=True)
    for i, s in enumerate(SLIDES, 1):
        im, fit, raw = make(s)
        for width in (1280, 1920):
            im.resize((width, round(width * 9 / 16)), Image.LANCZOS).save(os.path.join(out, f"acilis-{i}-{width}.webp"), "WEBP", quality=82, method=6)
        print(i, s["file"][len(W):], "kaynak", raw.size, "cikti", im.size, "donme %.2f derece, kalan %.3f, perspektif %.6f" % (np.degrees(np.arctan(fit[0])), fit[1], fit[2]))
