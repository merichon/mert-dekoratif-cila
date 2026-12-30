# Yapay zekâ destekli büyütme (Real-ESRGAN x2) + doku koruma.
# Model kenarları temizler ama ahşap damarını ve kumaş dokusunu siler; bu yüzden sonucu
# klasik iyileştirmeyle (enhance.py) karıştırıyoruz: kenar modelden, doku orijinalden.
# Gerekenler: pip install torch spandrel; ağırlık dosyası site/tools/models/RealESRGAN_x2plus.pth
# (https://github.com/xinntao/Real-ESRGAN/releases, BSD-3). Model yoksa çağıran klasik yönteme düşer.
import os
import numpy as np
from PIL import Image, ImageFilter, ImageOps
from enhance import enhance

MODEL = os.path.join(os.path.dirname(__file__), "models", "RealESRGAN_x2plus.pth")
_m = None


def available():
    try:
        import torch, spandrel  # noqa: F401
        return os.path.exists(MODEL)
    except Exception:
        return False


def _model():
    global _m
    if _m is None:
        import torch
        from spandrel import ModelLoader
        _m = ModelLoader().load_from_file(MODEL)
        _m.to("cuda" if torch.cuda.is_available() else "cpu").eval()
    return _m


def ai_hybrid(im, ai_weight=0.6):
    """2x büyütülmüş görüntü: ai_weight kadar model, kalanı klasik iyileştirme."""
    import torch
    im = ImageOps.exif_transpose(im).convert("RGB")
    m = _model()
    dev = next(m.model.parameters()).device
    t = torch.from_numpy(np.asarray(im).astype(np.float32) / 255).permute(2, 0, 1)[None].to(dev)
    with torch.no_grad():
        o = m(t)
    ai = Image.fromarray((o[0].permute(1, 2, 0).clamp(0, 1).cpu().numpy() * 255).astype(np.uint8))
    classic = enhance(im, min_width=ai.width).resize(ai.size, Image.LANCZOS)
    out = Image.blend(classic, ai, ai_weight)
    return out.filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2))
