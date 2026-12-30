# Tasarım sistemi: Vitrin

Beyaz zemin, antrasit yazı, büyük fotoğraf. Renk fotoğraftan gelir; arayüzde tek renk WhatsApp butonunun yeşili.

## Tokenlar (`site/src/css/tokens.css`)
| Token | Değer | Kullanım |
|---|---|---|
| `--zemin` | #FFFFFF | sayfa |
| `--zemin-2` | #F6F5F3 | footer, harita yer tutucu |
| `--cizgi` | #DCDAD6 | ince ayraç |
| `--yazi` | #2E2E2E | yazı, çizgi, çerçeveli buton |
| `--yazi-soluk` | #666461 | ikincil yazı |
| `--koyu` | #262626 | mobil menü, atlama bağlantısı |
| `--wa` / `--wa-koyu` | #166534 / #124F29 | yalnız WhatsApp butonu (ve çerez anahtarı) |

Boşluk `--s-1`..`--s-8`, okuma sütunu `--metin` 42rem. Köşeler kare, gölge yok.

## Yazı
Tek aile: Hanken Grotesk (`site/tools/fonts-fetch.py`, ağırlık 300..600). Başlıklar 300, gövde 400, butonlar 500. Büyük harf yalnız "MERT" yazısında ve karo başlıklarında. İngilizce "High gloss" büyük harfe çevrildiği yerde `lang="en"` alır (yoksa İ olur).

## Bileşenler
- `.gtitle`: iki yanında 1px çizgi olan ortalı bölüm başlığı. Sayfalarda her `h2` böyle.
- `.gtile`: fotoğraf karosu, koyu örtü (.56), büyük harf başlık, tek cümle, çerçeveli "İncele". 48em'den iki sütun; tek kalan karo satırı doldurur.
- `.ghero`: ana sayfa videosu. Telefonda tam ekran, 64em'den yazı solda, video sağda 9:16. Header üstünde saydam.
- `.banner`: hizmet sayfasının fotoğraf bandı, örtü .58.
- `.gshots`, `.works`: 4/5 kare, ortalı alt yazı; telefonda 2, geniş ekranda 3 sütun (`.works--2`: 2'ye bölünüp 3'e bölünmeyen grup).
- `.btn--wa` dolu yeşil, `.btn--ghost` 1px çerçeve.
- Logo: `amblem-maske.png` / `logo-maske.png` CSS maskesi, `currentColor` ile boyanır.

## Kurallar
- Üst etiket (eyebrow), 01/02 numarası, süs oku, gölge yok.
- Degrade yalnız video üstündeki okunurluk örtüsünde.
- Fotoğraf ya da video üstündeki yazı, altındaki kare bembeyaz olsa bile 4.5:1 sağlayacak örtüyle gelir.
- Dokunma hedefi en az 44px; odak çerçevesi her zeminde görünür; hareket azaltma tercihinde video oynamaz.
- Alt yazı ve alt metin yalnız görüneni söyler: müşteri, semt, tarih, süre yok.
