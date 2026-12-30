# Yazı tiplerini Google Fonts'tan bir kez indirir; site onları kendi sunucusundan verir (ziyaretçi Google'a bağlanmaz).
# Kullanım: python site/tools/fonts-fetch.py  -> site/src/fonts/*.woff2 + site/src/css/fonts.css
# Lisans: Bodoni Moda ve Hanken Grotesk, SIL Open Font License 1.1.
import os, re, urllib.request

URL = "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,500..700;1,6..96,500&family=Hanken+Grotesk:wght@400..600&display=swap"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
KEEP = {"latin", "latin-ext"}  # Türkçe harfler latin-ext'te
ROOT = os.path.join(os.path.dirname(__file__), "..", "src")
FONTS = os.path.join(ROOT, "fonts")
os.makedirs(FONTS, exist_ok=True)

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30).read()

css = get(URL).decode("utf-8")
out = ["/* fonts-fetch.py üretir; elle düzenlemeyin. */"]
for subset, body in re.findall(r"/\* ([\w-]+) \*/\s*@font-face \{(.*?)\}", css, re.S):
    if subset not in KEEP:
        continue
    fam = re.search(r"font-family: '([^']+)'", body).group(1)
    style = re.search(r"font-style: (\w+)", body).group(1)
    weight = re.search(r"font-weight: ([^;]+)", body).group(1).strip()
    src = re.search(r"url\(([^)]+)\)", body).group(1)
    rng = re.search(r"unicode-range: ([^;]+)", body).group(1).strip()
    extra = "".join(f"\n  {m.group(0)}" for m in re.finditer(r"font-(?:stretch|optical-sizing)[^;]*;", body))
    name = f"{fam.lower().replace(' ', '-')}-{style}-{subset}.woff2"
    data = get(src)
    open(os.path.join(FONTS, name), "wb").write(data)
    out.append(f"@font-face {{\n  font-family: '{fam}'; font-style: {style}; font-weight: {weight}; font-display: swap;{extra}\n  src: url(/fonts/{name}) format('woff2');\n  unicode-range: {rng};\n}}")
    print(name, len(data) // 1024, "KB")
open(os.path.join(ROOT, "css", "fonts.css"), "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
