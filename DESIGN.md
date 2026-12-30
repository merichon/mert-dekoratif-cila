# DESIGN.md — mertdekoratifcila.com

Derived from the shipped build in `site/src/css/` and `site/src/partials/`. Direction: "Cilalı yüzey", revised: flat, warm, matte. The earlier navy gradient panels with a highlight band were retired as generic.

## Idea
Ivory ipek-mat ground, solid espresso-walnut surfaces, one earthy accent. Colour and depth come from the real work: walnut tables and lacquered doors in the photographs. Nothing is simulated. No gradients, no sheen or glow, no glass, no edge highlights.

## Modes
Home and service pages: Persuade. Portfolio: Experience. Contact, legal, 404: Operate/Read.

## Colour (tokens.css)
| Token | Hex | Use |
|---|---|---|
| `--ipek` | #F3EEE6 | page ground |
| `--ipek-koyu` | #E8E0D3 | secondary sections |
| `--murekkep` | #1C1A17 | body text |
| `--murekkep-soluk` | #5E574E | secondary text |
| `--ceviz` / `--ceviz-acik` | #6B3E22 / #8A5A2B | links, focus ring on light, process band 1 |
| `--koyu` | #2A1D15 | solid dark surfaces: footer, mobile bar, mobile menu, gloss card, CTA and contact panels, process top band |
| `--koyu-soluk` | #B9B0A2 | secondary text on `--koyu` |
| `--vurgu` | #A8482A | accent fill (active chips, rules under section titles, hover underline) |
| `--vurgu-text` | #943F24 | accent as text (eyebrows, process numeral 3) |
| `--pirinc` | #C9A46A | hairlines, labels and links on `--koyu`, focus ring on dark |
| `--wa` / `--wa-koyu` | #166534 / #124F29 | WhatsApp buttons |
| `--cizgi` | #D9D0C3 | dividers |

Accents: kiremit (`--vurgu`) and brass (`--pirinc`, hairlines and on-dark labels only). Used sparingly.

Contrast: ivory on koyu 14.15, koyu-soluk on koyu 7.62, pirinc on koyu 7.01, vurgu-text on ivory 6.07 (and #A8482A on ivory 5.02), white on vurgu 5.79, white on wa 7.13, ink on ivory 15+, ceviz on ivory 7.78, ivory on ceviz 7.78, murekkep-soluk on ipek-koyu 5.44. `--vurgu` as text on ipek-koyu is 4.42, so text uses `--vurgu-text`.

One theme. No dark mode.

## Type
- Headings: Bodoni Moda 600 (italic 500 for numerals), only at 28px and up. H1 `clamp(2.25rem … 4rem)`, line-height 1.1 with a small top pad so Turkish capital dots clear the eyebrow.
- Body and UI: Hanken Grotesk 400–600, 17px base, 1.6, 65ch measure. H3 and card titles use Hanken.
- Labels: 12px, 600, uppercase, +0.08em, `lang="tr"`. Tabular figures for phone numbers.

## Shape
Radius 2–4px. `.kapak` door-panel profile: 1px `--cizgi` border plus inner 1px line at 40% brass, used on service rows, photo frames, map, phone buttons. Soft wide shadows only on ivory cards; none on dark surfaces.

## Layout
- Mobile first, gutters 16/24/32px, max width 72rem. Breakpoints: 40em, 48em (hero split, mobile bar off), 64em (inline nav; below it a toggle menu).
- Home hero: full-bleed photo on top, text on ivory below. From 48em: text left, photo right. Text holds H1, lede, WhatsApp and Call, quote composer.
- Then: catalogue rows, mat card (real photo) beside a plain dark gloss card with a short note that photos are coming, three-photo selection, wood strip, "Katman katman" layered process, workshop block.
- Service pages: breadcrumb, hero, apply list, prose, matching works, process, FAQ, other services, closing dark CTA. The earlier simulated finish swatch is gone (`partials/sheen-swatch.html` is unused).
- Process: `ol role="list"`, overlapping bands, bottom-up: walnut, sanding tone, ivory, solid koyu top band.

## Components
Header (ivory) with wordmark and skip link. Footer on `--koyu`. WhatsApp CTA (`wa.me/905301360896?text=` encoded) always paired with Call. Mobile bar on `--koyu` with green WhatsApp plus outlined Call: hidden (and `inert`, `aria-hidden`, `visibility:hidden`) while any CTA pair or the footer is on screen. Quote composer: `aria-pressed` chips on ivory, active chip is kiremit with white text; link, label and preview update live. Work card with native `dialog` lightbox. Map facade loads its iframe on click.

## Motion
Hover lifts of 2px, arrow nudges, chip colour changes. All collapse under `prefers-reduced-motion`.

## Accessibility
Focus ring 2px, `--ceviz` on light, `--pirinc` on `--koyu`, 2px offset. Touch targets 44px and up. No horizontal scroll at 320px.

## Banned
Glassmorphism, any gradient (fills, text, borders), highlight bands, glow, rating or counters, stock or AI imagery, emoji, grain textures, 18px rounded cards, navy.

## Content rules
Copy lives in `content/`. `[DOLDUR…]` lines are dropped from published HTML and listed in the build output. Instagram and email render only when filled. UI strings missing from `content/` are defaults in `site/build.mjs` (`UI`), e.g. the gloss card note.
