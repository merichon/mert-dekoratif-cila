# mertdekoratifcila.com — yeniden yapım

## İşletme
Mert Dekoratif Cila Atölyesi — Buca / İzmir. Lake cila (ipek mat, high gloss), ahşap cila & doğal vernik, mobilya boyama & yenileme, özel renk / patina / varak.
- Tel/WhatsApp: 0530 136 08 96 · Tel: 0539 792 87 85
- Adres: Seyhan Mah. 641/1 Sk. No: 36, Buca / İzmir
- Saatler: Pazartesi–Cuma 08:30–19:30, Cumartesi 08:30–14:00, Pazar kapalı (sahibi 2026-12-30 onayladı)
- Harita: 38.3716406, 27.1391415
- E-posta yok, fiyat yok. Instagram linki şu an placeholder (instagram.com) — gerçek profil kullanıcıdan alınacak.

## Mevcut site (referans)
`_live/` klasöründe canlı sitenin kopyası: tek sayfa statik HTML + `styles.css`, Vercel'de barınıyor.
Korunacaklar: GA4 (`G-TV3BQZGJXH`), Google site verification meta, favicon seti, JSON-LD, Vercel Speed Insights. Cookiebot kaldırıldı (deneme süresi bitince bildirimi duraklattı); çerez onayını siteden sunulan vanilla-cookieconsent yönetir (`site/src/vendor/`, ayar `main.js`).
Görseller: `_live/assets/` (logo_clean.png 925 KB ve p3.png 706 KB optimize edilmeli).

## Hedef
- Dil: Türkçe. Statik site (Vercel), framework'süz veya hafif (karar `site-architect` ajanında).
- Çok sayfa: Ana sayfa, Hizmetler (her hizmete ayrı sayfa — yerel SEO), Portföy, Hakkımızda, İletişim.
- Yerel SEO: "İzmir lake cila", "Buca mobilya boyama" vb.; LocalBusiness JSON-LD; sitemap.xml, robots.txt.
- Mobil öncelikli, hızlı (WebP/AVIF, lazy-load), erişilebilir (WCAG AA).
- Her CTA: WhatsApp ön-dolu mesaj + telefon.

## Kurallar
- Uydurma bilgi yok: yorum, fiyat, yıl, müşteri sayısı, sertifika eklenmez; bilinmeyen yer `[DOLDUR: ...]` olarak bırakılır.
- Metinler `humanizer` kurallarıyla, UI işi `impeccable` skill'i ile.
- `_live/` salt okunur referanstır; yeni site `site/` altında.
- Yayına alma (Vercel deploy), DNS veya domain değişikliği kullanıcı onayı olmadan yapılmaz.

## Proje skill'leri (`.claude/skills/`, kaynaklar SOURCES.md'de)
- site-qa: `web-quality-audit`, `accessibility`, `core-web-vitals`, `performance`, `best-practices`
- copy-seo: `seo`, `copywriting`, `copy-editing`, `cro` (İngilizce yazılmış; Türkçe metinde bu dosyadaki kurallar önce gelir)

## Ajanlar (`.claude/agents/`)
| Ajan | Model | İş |
|---|---|---|
| site-architect | opus | Site haritası, teknoloji, tasarım yönü, iş bölümü |
| site-builder | sonnet | HTML/CSS/JS uygulama, görsel optimizasyonu |
| copy-seo | sonnet | Türkçe metin, meta, JSON-LD, yerel SEO |
| site-qa | sonnet | Tarayıcıda mobil/masaüstü, erişilebilirlik, Lighthouse, link kontrolü |

## Sahibinin onayladığı çalışma bilgileri (2026-12-30)
- Söküm, taşıma, montaj atölyede: evden söküp alıyor, atölyede boyayıp geri getirip takıyorlar. Evde boya yapılmıyor; mutfak gövdesi de atölyede boyanıyor.
- Tipik teslim: 15–20 iş günü.
- Kumaş değişimi ve döşeme işi de üstleniliyor.
- Oymalı parçalar elle hazırlanıyor.
- Teslim sonrası atölyeden kaynaklanan kusur ücretsiz düzeltiliyor (süreli garanti sözü yok).
- İzmir dışından iş ve mimar/proje işi alınıyor.
- Portföydeki "bilgisayarda iyileştirildi" notu sahibinin isteğiyle kaldırıldı.
- Ölçüye göre mobilya sitede "yapıyoruz" diye yazılır (sahibi 2026-12-30: "yaptırıp değil yapıyoruz").
