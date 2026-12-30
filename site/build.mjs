// mertdekoratifcila.com derleme betigi. Yalnizca Node yerlesik modulleri. Calistir: node site/build.mjs
// Sozlesme: docs/PLAN.md §2. Girdi: content/**, site/src/**. Cikti: site/dist/
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync, rmSync, statSync } from 'node:fs';
const CC_FILE = 'cookieconsent-3.1.0.js'; // site/src/vendor altindaki kutuphane surumu
import { join, dirname, resolve, extname } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = resolve(import.meta.dirname, '..');
const SRC = join(ROOT, 'site', 'src');
const DIST = join(ROOT, 'site', 'dist');
const CONTENT = join(ROOT, 'content');
const read = (p) => readFileSync(p, 'utf8');
const warnings = [];
const warn = (where, what) => warnings.push(`${where}: ${what}`);

// ---------------------------------------------------------------- yardimcilar
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => String(s).toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hasTodo = (s) => typeof s === 'string' && s.includes('[DOLDUR');
const filled = (s) => typeof s === 'string' && s.trim() !== '' && !hasTodo(s);
const hash = (s) => createHash('md5').update(s).digest('hex').slice(0, 8);
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

// ---------------------------------------------------------------- sablon motoru
const partialCache = {};
const partial = (n) => (partialCache[n] ??= read(join(SRC, 'partials', `${n}.html`)));
const get = (ctx, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), ctx);
function render(tpl, ctx) {
  tpl = tpl.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, n) => render(partial(n), ctx));
  let prev;
  do {
    prev = tpl;
    tpl = tpl.replace(/\{\{#if ([\w.]+)\}\}((?:(?!\{\{#if)[\s\S])*?)\{\{\/if\}\}/g, (m, k, body) => (get(ctx, k) ? body : ''));
  } while (tpl !== prev);
  tpl = tpl.replace(/\{\{\{([\w.]+)\}\}\}/g, (m, k) => get(ctx, k) ?? '');
  tpl = tpl.replace(/\{\{([\w.]+)\}\}/g, (m, k) => esc(get(ctx, k) ?? ''));
  return tpl;
}

// ---------------------------------------------------------------- Markdown alt kumesi
function inline(s) {
  s = esc(s);
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${u}">${t}</a>`);
  return s;
}
function parseFile(file) {
  const raw = read(file).replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const name = file.split(/[\\/]/).pop();
  const fm = {};
  const body = m ? m[2] : raw;
  if (m) {
    for (const line of m[1].split('\n')) {
      const i = line.indexOf(':');
      if (i < 1) continue;
      const k = line.slice(0, i).trim();
      let v = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
      if (hasTodo(v)) { warn(name, `frontmatter ${k}: ${v}`); continue; }
      fm[k] = v;
    }
  }
  // govde -> bloklar -> bolumler
  const sections = [{ title: '', slug: '', blocks: [] }];
  let cur = sections[0], para = [], list = null, skipping = false;
  const flush = () => {
    if (para.length) cur.blocks.push({ t: 'p', text: para.join(' ') });
    para = []; list = null;
  };
  for (const line0 of body.split('\n')) {
    const line = line0.trim();
    if (line === '') { flush(); continue; }
    if (hasTodo(line)) { warn(name, line); flush(); continue; }
    let mm;
    if ((mm = line.match(/^## (.+)$/))) {
      flush();
      cur = { title: mm[1], slug: slugify(mm[1]), blocks: [] };
      sections.push(cur);
    } else if ((mm = line.match(/^### (.+)$/))) {
      flush(); cur.blocks.push({ t: 'h3', text: mm[1] });
    } else if ((mm = line.match(/^- (.+)$/))) {
      if (!list || list.t !== 'ul') { flush(); list = { t: 'ul', items: [] }; cur.blocks.push(list); }
      list.items.push(mm[1]);
    } else if ((mm = line.match(/^\d+\. (.+)$/))) {
      if (!list || list.t !== 'ol') { flush(); list = { t: 'ol', items: [] }; cur.blocks.push(list); }
      list.items.push(mm[1]);
    } else {
      if (list) list = null;
      para.push(line);
    }
  }
  flush();
  const intro = sections.shift();
  return { file: name, fm, intro: intro.blocks, sections: sections.filter((s) => s.blocks.length) };
}
function blocksHtml(blocks) {
  return blocks.map((b) => {
    if (b.t === 'h3') return `<h3>${inline(b.text)}</h3>`;
    if (b.t === 'p') return `<p>${inline(b.text)}</p>`;
    const tag = b.t;
    return `<${tag}>${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${tag}>`;
  }).join('\n');
}
function faqHtml(blocks) {
  const out = []; let open = null;
  for (const b of blocks) {
    if (b.t === 'h3') { open = { q: b.text, a: [] }; out.push(open); }
    else if (open) open.a.push(b);
  }
  const full = out.filter((d) => d.a.length);
  out.filter((d) => !d.a.length).forEach((d) => warn('SSS', `cevabi bos soru yayinlanmadi: ${d.q}`));
  return `<div class="faq">${full.map((d) => `<details><summary>${inline(d.q)}</summary><div class="faq__a">${blocksHtml(d.a)}</div></details>`).join('')}</div>`;
}

// ---------------------------------------------------------------- icerik
const site = JSON.parse(read(join(CONTENT, 'site.json')));
const schemaObj = JSON.parse(read(join(CONTENT, 'schema.json')));
let worksRaw = JSON.parse(read(join(CONTENT, 'portfolyo.json')));
worksRaw = (Array.isArray(worksRaw) ? worksRaw : worksRaw.items || []);
for (const w of worksRaw) if (hasTodo(w.todo)) warn('portfolyo.json', w.todo);
const MANI = JSON.parse(read(join(SRC, 'img', 'manifest.json')));
const BASE = (site.url || 'https://www.mertdekoratifcila.com').replace(/\/$/, '');

const UI = {
  menu: 'Menü', mainNav: 'Ana menü', footerNav: 'Sayfalar', pages: 'Sayfalar', services: 'Hizmetler', servicesNav: 'Hizmetler',
  crumbs: 'Konum', home: 'Ana sayfa', enlarge: 'Büyüt', enlarged: 'Büyütülmüş fotoğraf', close: 'Kapat',
  address: 'Adres', phones: 'Telefon', hours: 'Çalışma saatleri', mapTitle: 'Mert Dekoratif Cila Atölyesi harita konumu', openMap: 'Haritada aç', visitTitle: 'Atölyeye gelin', visitText: 'Gelmeden önce arayın, sizi bekleyelim.', mapConsentText: 'Harita Google\'dan yüklenir ve Google çerez bırakabilir. Göstermek için izniniz gerekir; yol tarifi bağlantısı izinsiz de çalışır.',
  showMap: 'Haritayı göster', cookieSettings: 'Çerez ayarları', mapUnavailable: 'Harita şu an yüklenemiyor. Konumu "Haritada aç" bağlantısından görebilirsiniz.', directions: 'Yol tarifi al', call: 'Ara', whatsapp: "WhatsApp'tan yazın",
  mat: 'İpek mat', gloss: 'High gloss', finishGroup: 'Yüzey görünümü',
  surface: 'Yüzey', service: 'Hizmet', similar: 'Benzerini istiyorum', allWorks: 'Tüm işler', otherServices: 'Diğer hizmetler',
  skip: 'İçeriğe geç', cookiePolicy: 'Çerez politikası', requestLocation: 'Konum iste', composerSend: "Bu mesajla WhatsApp'a yazın",
  requestLocationMessage: 'Merhaba, atölyenizin konumunu gönderir misiniz?', instagram: 'Instagram',
  ...(site.labels || {}),
};

const addr = typeof site.address === 'string' ? site.address : `${site.address.street}, ${site.address.district} / ${site.address.city}`;
const phones = site.phones || [];
const geo = site.geo || {};
const directions = `https://www.google.com/maps/dir/?api=1&destination=${geo.lat},${geo.lng}`;
const mapEmbed = 'https://maps.google.com/maps?q=Mert+Dekoratif+Cila+Atolyesi+Buca+Izmir&t=&z=18&ie=UTF8&iwloc=&output=embed';
const mapOpen = `https://maps.google.com/?q=${geo.lat},${geo.lng}`;
const instagram = filled(site.instagram) ? site.instagram : '';
const email = filled(site.email) ? site.email : '';
const waLink = (msg) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg)}`;

// sayfalar
const pages = readdirSync(CONTENT).filter((f) => f.endsWith('.md')).map((f) => {
  const p = parseFile(join(CONTENT, f));
  let slug = (p.fm.slug ?? '').trim();
  if (slug.endsWith('.html')) p.url = '/' + slug.replace(/^\/+/, '');
  else {
    slug = slug.replace(/^\/+|\/+$/g, '');
    if (p.fm.type === 'service' && !slug.startsWith('hizmetler/')) slug = `hizmetler/${slug}`;
    p.url = slug ? `/${slug}/` : '/';
  }
  const parts = p.url.replace(/\.html$/, '').split('/').filter(Boolean);
  p.key = parts.length ? parts[parts.length - 1] : 'anasayfa';
  p.type = p.fm.type;
  p.order = Number(p.fm.order) || 99;
  p.name = (p.fm.h1 || '').split(':')[0].trim();
  return p;
});
const byType = (t) => pages.filter((p) => p.type === t);
const servicePages = byType('service').sort((a, b) => a.order - b.order);
const serviceByKey = Object.fromEntries(servicePages.map((p) => [p.key, p]));

// ---------------------------------------------------------------- gorsel yardimcilari
const POS = { 'petrol-patina-konsol': '50% 55%', 'high-gloss-ceviz-masa': '50% 60%', 'yesil-lake-tv-unitesi': '50% 62%', 'beyaz-lake-mutfak': '50% 38%', 'beyaz-lake-gardirop': '50% 45%', 'ceviz-masa': '60% 60%', 'mutfak-dolabi': '50% 45%', 'panjur-lake': '25% 50%', 'yesil-lake-konsol': '50% 55%', 'klasik-kanepe': '50% 45%' };
const pos = (k) => POS[k] || '50% 50%';
function imgKey(k, where) {
  if (!MANI[k] || !MANI[k].widths) { warn(where, `gorsel anahtari yok: ${k}`); return 'ceviz-masa'; }
  return k;
}
function srcset(key, ext) { return MANI[key].widths.map((w) => `/img/${key}-${w}.${ext} ${w}w`).join(', '); }
function picture(key, { sizes = '100vw', alt = '', lazy = true, priority = false, where = '' } = {}) {
  key = imgKey(key, where);
  const m = MANI[key];
  const mid = m.widths.find((w) => w >= 828) || m.widths[m.widths.length - 1];
  const attrs = priority ? 'fetchpriority="high" decoding="async"' : `${lazy ? 'loading="lazy" ' : ''}decoding="async"`;
  return `<picture><source type="image/avif" srcset="${srcset(key, 'avif')}" sizes="${sizes}"><source type="image/webp" srcset="${srcset(key, 'webp')}" sizes="${sizes}"><img src="/img/${key}-${mid}.webp" width="${m.w}" height="${m.h}" alt="${esc(alt)}" ${attrs}></picture>`;
}
// fotograf karosu ve secki karesi
const tile = ({ url, image, alt, title, text, sizes = '(min-width: 48em) 50vw, 100vw' }, where) => `<a class="gtile" href="${url}" style="--pos:${pos(image)}">${picture(image, { sizes, alt, where })}<span class="gtile__ov"><span class="gtile__name">${title}</span><span class="gtile__text">${esc(text)}</span><span class="gtile__see">İncele</span></span></a>`;
const fullWebp = (key) => { const ws = MANI[key].widths.filter((w) => w <= 1200); return `/img/${key}-${ws[ws.length - 1]}.webp`; };

// ---------------------------------------------------------------- global baglam
const phone1 = phones[0] || { display: '', e164: '' };
const G = {
  siteName: site.name, ui: UI, phone1, hours: site.hours, addressLine: addr, serviceArea: site.serviceArea,
  year: new Date().getFullYear(),
  phonesHtml: phones.map((p) => `<a class="tel" href="tel:${esc(p.e164)}" data-phone>${esc(p.display)}</a>`).join(''),
};
const P = (name, vars) => render(partial(name), { ...G, ...vars });
const mapBox = `<div class="map-box" data-map><div class="map-box__ph" data-map-ph><p>${esc(UI.mapConsentText)}</p><button class="btn btn--ghost btn--compact" type="button" data-map-consent>${esc(UI.showMap)}</button><p class="map-box__msg" data-map-msg hidden>${esc(UI.mapUnavailable)}</p></div><iframe data-map-src="${esc(mapEmbed)}" title="${esc(UI.mapTitle)}" width="600" height="420" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`;

const ctaWa = ({ message, label, variant = 'primary', service = '', attrs = '', labelAttrs = '' }) =>
  P('cta-whatsapp', { href: waLink(message), label: label || UI.whatsapp, variant, service, attrs, labelAttrs });
const ctaPhone = ({ variant = 'primary', service = '', label, e164 = phone1.e164 }) => P('cta-phone', { variant, service, label: label || UI.call, e164 });
const ctaInsta = () => (filled(site.instagram) ? `<a class="btn btn--ghost btn--ig" href="${esc(site.instagram)}" target="_blank" rel="noopener" data-ga="instagram"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-instagram"/></svg>Instagram</a>` : '');
const ctaPair = (o) => `<div class="cta-pair">${ctaWa(o)}${ctaPhone({ variant: o.variant, service: o.service })}${ctaInsta()}</div>`;

const serviceTiles = () => servicePages.map((s) => tile({ url: s.url, image: s.fm.tile_image || s.fm.image, alt: s.fm.tile_alt || s.fm.image_alt || '', title: esc(s.fm.tile_title || s.name), text: s.fm.tile_text || s.fm.lede || '', sizes: '(min-width: 64em) 20vw, (min-width: 48em) 50vw, 100vw' }, s.file)).join('');

function nav(items, current, cls = '') {
  return items.map((i) => {
    const on = current === i.href || (i.href !== '/' && current.startsWith(i.href));
    return `<li><a href="${i.href}"${on ? ' aria-current="page"' : ''}>${esc(i.label)}</a></li>`;
  }).join('');
}
const navItems = site.nav || [];
const footerServices = servicePages.map((s) => `<li><a href="${s.url}">${esc(s.name)}</a></li>`).join('');
const instaLink = instagram ? `<a href="${esc(instagram)}" target="_blank" rel="noopener">${esc(UI.instagram)}</a> · ` : '';
const footerLinks = `${instaLink}<a href="/cerez-politikasi/">${esc(UI.cookiePolicy)}</a> <button class="linklike" type="button" data-cookie-settings>${esc(UI.cookieSettings)}</button>`;

function workItem(w, whereTag) {
  const key = imgKey(w.image, 'portfolyo.json');
  const wa = `<a class="work__more" href="${waLink(w.wa_message || site.waDefault)}" target="_blank" rel="noopener" data-wa data-service="${esc(whereTag)}">${esc(UI.similar)}</a>`;
  return P('work-item', { title: w.title, alt: w.alt || w.title, full: fullWebp(key), pos: pos(key), wa,
    picture: picture(key, { sizes: '(min-width: 48em) 33vw, 50vw', alt: w.alt || w.title, where: 'portfolyo.json' }) });
}
// 3'e bolunmeyip 2'ye bolunen grup iki sutun olur: bos sutun kalmaz
const worksGrid = (items, tag) => `<div class="works${items.length % 3 && items.length % 2 === 0 ? ' works--2' : ''}">${items.map((w) => workItem(w, tag)).join('')}</div>`;
const title = (t) => `<h2 class="gtitle"><span>${inline(t)}</span></h2>`;
// h2'si cizgili baslik olan okuma sutunu
const proseSection = (s) => `${title(s.title)}\n${blocksHtml(s.blocks)}`;
const proseWrap = (secs) => secs.length ? `<section class="gsec"><div class="col prose">${secs.map(proseSection).join('\n')}</div></section>` : '';
const colSection = (heading, body) => `<section class="gsec"><div class="col">${title(heading)}${body}</div></section>`;
function stepsFrom(section) {
  if (!section) return null;
  const ol = section.blocks.find((b) => b.t === 'ol');
  if (!ol) return null;
  const note = section.blocks.filter((b) => b.t === 'p').map((b) => b.text).join(' ');
  return { steps: ol.items.map((s) => `<li>${inline(s)}</li>`).join(''), note };
}
const sectionBy = (p, ...slugs) => p.sections.find((s) => slugs.includes(s.slug));
const closingCta = (p) => `<section class="gsec gsec--end"><div class="col">${title(p.fm.h1)}${ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key })}</div></section>`;
const crumbs = (items) => P('breadcrumb', { items: items.map((c, i) => i === items.length - 1
  ? `<li><span aria-current="page">${esc(c.name)}</span></li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`).join('') });
const pageHead = (p, extra = '') => `<div class="wrap page-head"><h1>${esc(p.fm.h1)}</h1><p class="lede">${esc(p.fm.lede)}</p>${extra}</div>`;
const banner = (p, crumbHtml) => `<section class="banner" style="--pos:${pos(p.fm.image)}"><div class="banner__media">${picture(p.fm.image, { sizes: '100vw', priority: true, alt: p.fm.image_alt || '', where: p.file })}</div><div class="wrap banner__in">${crumbHtml}<h1>${esc(p.fm.h1)}</h1><p class="lede">${esc(p.fm.lede)}</p>${ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key })}</div></section>`;
const mapLink = (href, label) => `<a class="btn btn--ghost btn--compact" href="${href}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-pin"/></svg><span>${esc(label)}</span></a>`;

// ---------------------------------------------------------------- sayfa baglamlari
function buildContext(p) {
  const ctx = { ...G, page: p, pageKey: p.key, serviceKey: p.key, title: p.fm.title, description: p.fm.description,
    h1: p.fm.h1, lede: p.fm.lede, noindex: p.type === '404', canonical: p.type === '404' ? '' : BASE + p.url,
    ogImage: `${BASE}/img/${p.fm.image && existsSync(join(SRC, 'img', `og-${p.fm.image}.jpg`)) ? `og-${p.fm.image}.jpg` : 'og-ceviz-masa.jpg'}`, cssUrl: assets.css, jsUrl: assets.js, ccUrl: `/js/${CC_FILE}`, sprite: SPRITE,
    navItems: nav(navItems, p.url), footerNav: nav([{ label: 'Ana sayfa', href: '/' }, ...navItems], p.url === '/' ? '/' : p.url).replace(/ aria-current="page"/g, ''),
    instaHead: instagram ? `<a class="site-header__ig" href="${esc(instagram)}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-instagram"/></svg><span class="sr">Instagram</span></a>` : '',
    footerServices, footerLinks, waHref: waLink(p.fm.wa_message || site.waDefault), preload: '', lightbox: '', content: '' };
  ctx.footerNav = [...navItems, { label: 'Rehber', href: '/rehber/' }].map((i) => `<li><a href="${i.href}">${esc(i.label)}</a></li>`).join('');
  // JSON-LD
  const ld = [JSON.stringify(schemaObj)];
  if (p.type === 'service') {
    ld.push(JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: UI.home, item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: UI.services, item: BASE + '/hizmetler/' },
      { '@type': 'ListItem', position: 3, name: p.name, item: BASE + p.url }] }));
    ld.push(JSON.stringify({ '@context': 'https://schema.org', '@type': 'Service', name: p.name, serviceType: p.name, description: p.fm.description, url: BASE + p.url,
      ...(p.fm.image && existsSync(join(SRC, 'img', `og-${p.fm.image}.jpg`)) ? { image: `${BASE}/img/og-${p.fm.image}.jpg` } : {}),
      provider: { '@id': schemaObj['@id'] }, areaServed: schemaObj.areaServed }));
  }
  if (p.type === 'guide') {
    ld.push(JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: UI.home, item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Rehber', item: BASE + '/rehber/' },
      { '@type': 'ListItem', position: 3, name: p.fm.h1, item: BASE + p.url }] }));
    ld.push(JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: p.fm.h1, description: p.fm.description, inLanguage: 'tr',
      author: { '@id': schemaObj['@id'] }, publisher: { '@id': schemaObj['@id'] }, mainEntityOfPage: BASE + p.url }));
  }
  ctx.jsonld = ld.map((j) => `<script type="application/ld+json">${j.replace(/</g, '\\u003c')}</script>`).join('\n');
  if (p.type === 'home') ctx.preload = `<link rel="preload" as="image" href="${media['acilis-poster.jpg']}" media="(max-width: 63.99em)" fetchpriority="high">`;
  if (p.type === 'service' && p.fm.image) {
    const k = imgKey(p.fm.image, p.file);
    ctx.preload = `<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset(k, 'avif')}" imagesizes="100vw" fetchpriority="high">`;
  }
  return ctx;
}

const layouts = {};
const layout = (t) => (layouts[t] ??= read(join(SRC, 'layouts', `${t}.html`)));

function buildBody(p, ctx) {
  const works = worksRaw.map((w) => ({ ...w, svc: (w.service || '').split('/').filter(Boolean).pop() }));
  switch (p.type) {
    case 'home': {
      const c = site.composer || {};
      const chips = (arr) => (arr || []).map((o) => { const x = typeof o === 'string' ? { label: o, text: o } : o; return `<button class="chip" type="button" aria-pressed="false" data-text="${esc(x.text ?? x.label)}">${esc(x.label)}</button>`; }).join('');
      const msg = p.fm.wa_message || site.waDefault;
      ctx.videoUrl = media['acilis.mp4'];
      ctx.posterUrl = media['acilis-poster.jpg'];
      ctx.heroSlides = [1, 2, 3, 4, 5].map((i) => `<div class="ghero__col"><img src="${media[`sutun-${i}.jpg`]}" width="432" height="768" alt="" loading="lazy" decoding="async"><video muted loop playsinline preload="none" width="432" height="768" tabindex="-1" data-col-src="${media[`sutun-${i}.mp4`]}"></video></div>`).join('');
      ctx.heroCta = ctaWa({ message: msg, label: UI.whatsapp, service: p.key }) + ctaPhone({ service: p.key }) + ctaInsta();
      ctx.composer = c.what ? P('wa-composer', { template: c.template, whatDefault: c.whatDefault || '', finishDefault: c.finishDefault || '', buttonLabel: c.buttonLabel || UI.whatsapp,
        defaultMsg: msg, sendLabel: UI.composerSend, title: c.title, whatLabel: c.whatLabel, finishLabel: c.finishLabel, whatChips: chips(c.what), finishChips: chips(c.finish),
        button: ctaWa({ message: msg, label: c.buttonLabel || UI.whatsapp, service: p.key, attrs: ' data-composer-link', labelAttrs: ' data-composer-label' }) }) : '';
      ctx.serviceTiles = serviceTiles();
      ctx.eyebrow = p.fm.eyebrow || '';
      ctx.matGlossTitle = p.fm.mat_gloss_title;
      ctx.finishTiles = tile({ url: '/hizmetler/lake-cila/', image: 'kemerli-lake-dolap', alt: 'Kemerli kapaklı, ipek mat lake dolap', title: esc(p.fm.mat_title || UI.mat), text: p.fm.mat_text }, p.file)
        + tile({ url: '/hizmetler/ahsap-cila-vernik/', image: 'high-gloss-damarli-tabla', alt: 'Işığı yansıtan high gloss ahşap yüzey', title: `<span lang="en">${esc(p.fm.gloss_title || UI.gloss)}</span>`, text: p.fm.gloss_text }, p.file);
      ctx.portfolioTitle = p.fm.portfolio_title || UI.allWorks;
      ctx.shots = works.filter((w) => w.home).sort((x, y) => x.home - y.home).map((w) => `<figure class="gshot" style="--pos:${pos(w.image)}">${picture(imgKey(w.image, 'portfolyo.json'), { sizes: '(min-width: 48em) 33vw, 50vw', alt: w.alt || w.title, where: 'portfolyo.json' })}<figcaption>${esc(w.title)}</figcaption></figure>`).join('');
      const proc = p.sections.find((s) => s.blocks.some((b) => b.t === 'ol'));
      const st = stepsFrom(proc) || { steps: '', note: '' };
      ctx.processTitle = p.fm.process_title || (proc && proc.title) || '';
      ctx.steps = st.steps; ctx.processNote = st.note;
      ctx.workshopPicture = picture('boya-kabini-uygulama', { sizes: '(min-width: 48em) 28rem, 92vw', alt: 'Boya kabininde masa tablalarına cila uygulaması', where: p.file });
      ctx.visitTitle = p.fm.visit_title || UI.visitTitle;
      ctx.mapBox = mapBox;
      ctx.openMapLink = mapLink(mapOpen, UI.openMap);
      ctx.directionsLink = mapLink(directions, UI.directions);
      ctx.requestLocation = ctaWa({ message: UI.requestLocationMessage, label: UI.requestLocation, variant: 'compact', service: p.key });
      ctx.nap = P('nap', {});
      break;
    }
    case 'services': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: p.name || p.fm.h1 }]);
      ctx.pageHead = pageHead(p);
      ctx.serviceTiles = serviceTiles();
      // "Hangi isi secmeli" listesi karolarin metniyle ayni; tekrar basilmaz
      ctx.prose = proseWrap(p.sections.filter((s) => s.slug !== 'hangi-isi-secmeli'));
      ctx.cta = closingCta(p);
      break;
    }
    case 'service': {
      ctx.banner = banner(p, crumbs([{ name: UI.home, url: '/' }, { name: UI.services, url: '/hizmetler/' }, { name: p.name }]));
      const apply = sectionBy(p, 'nerelere-uygulanir');
      const how = sectionBy(p, 'nasil-calisiyoruz');
      const faq = sectionBy(p, 'sik-sorulanlar', 'sik-sorulan-sorular');
      if (apply) {
        const ul = apply.blocks.find((b) => b.t === 'ul');
        const rest = apply.blocks.filter((b) => b !== ul);
        ctx.apply = colSection(apply.title, (ul ? `<ul class="apply-list">${ul.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>` : '') + (rest.length ? `<div class="prose">${blocksHtml(rest)}</div>` : ''));
      }
      ctx.extras = proseWrap(p.sections.filter((s) => ![apply, how, faq].includes(s)));
      const mine = works.filter((w) => w.svc === p.key);
      ctx.works = mine.length ? `<section class="gsec">${title('Atölyeden işler')}<div class="wrap">${worksGrid(mine, p.key)}</div></section>` : '';
      if (mine.length) ctx.lightbox = render(partial('lightbox'), G);
      const st = stepsFrom(how);
      ctx.process = st ? colSection(how.title, render(partial('process'), { steps: st.steps, note: st.note ? inline(st.note) : '' })) : how ? proseWrap([how]) : '';
      ctx.faq = faq ? colSection(faq.title, `${faqHtml(faq.blocks)}${ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key })}`) : '';
      ctx.others = `<section class="gsec">${title(UI.otherServices)}<div class="wrap"><ul class="row-links">${servicePages.filter((s) => s !== p).map((s) => `<li><a href="${s.url}">${esc(s.name)}</a></li>`).join('')}</ul></div></section>`;
      ctx.cta = closingCta(p);
      break;
    }
    case 'portfolio': {
      ctx.pageHead = pageHead(p, ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key }));
      ctx.groups = servicePages.map((s) => ({ s, items: works.filter((w) => w.svc === s.key) })).filter((g) => g.items.length)
        .map((g) => `<section class="gsec">${title(g.s.name)}<div class="wrap">${worksGrid(g.items, g.s.key)}</div></section>`).join('');
      ctx.lightbox = render(partial('lightbox'), G);
      ctx.prose = proseWrap(p.sections);
      break;
    }
    case 'about': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: p.fm.h1 }]);
      ctx.pageHead = pageHead(p, ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key }));
      ctx.figs = [['boya-kabini-uygulama', 'Boya kabininde masa tablalarına cila uygulaması'], ['boya-kabini-masalar', 'Boya kabininde kuruyan ahşap masa tablaları']]
        .map(([k, alt]) => `<figure class="ph" style="--pos:${pos(k)}">${picture(k, { sizes: '(min-width: 64em) 28rem, (min-width: 40em) 45vw, 92vw', alt, where: p.file })}</figure>`).join('');
      ctx.prose = p.sections.map(proseSection).join('\n');
      ctx.nap = P('nap', {});
      ctx.directionsLink = mapLink(directions, UI.directions);
      break;
    }
    case 'contact': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: p.fm.h1 }]);
      ctx.pageHead = pageHead(p);
      ctx.phoneList = phones.map((ph) => `<li><a href="tel:${esc(ph.e164)}" data-phone data-service="${p.key}"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-phone"/></svg>${esc(ph.display)}</a></li>`).join('');
      ctx.waBtn = ctaWa({ message: p.fm.wa_message || site.waDefault, service: p.key });
      ctx.directionsLink = mapLink(directions, UI.directions);
      ctx.openMapLink = mapLink(mapOpen, UI.openMap);
      ctx.emailLine = email ? `<p><a href="mailto:${esc(email)}">${esc(email)}</a></p>` : '';
      ctx.instaLine = instagram ? `<p><a href="${esc(instagram)}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-instagram"/></svg>${esc(UI.instagram)}</a></p>` : '';
      ctx.map = mapBox;
      ctx.prose = proseWrap(p.sections);
      break;
    }
    case 'legal': {
      ctx.pageHead = pageHead(p);
      ctx.prose = proseWrap(p.sections).replace('class="gsec"', 'class="gsec gsec--end"');
      break;
    }
    case 'guide-index': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: p.fm.h1 }]);
      ctx.pageHead = pageHead(p);
      ctx.prose = `<section class="gsec gsec--end"><ul class="col guide-list">${byType('guide').sort((a, b) => a.order - b.order).map((g) => `<li><a href="${g.url}">${esc(g.fm.h1)}</a><p>${esc(g.fm.summary)}</p></li>`).join('')}</ul></section>`;
      break;
    }
    case 'guide': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: 'Rehber', url: '/rehber/' }, { name: p.fm.h1 }]);
      ctx.pageHead = pageHead(p);
      const faq = sectionBy(p, 'sik-sorulanlar');
      ctx.prose = proseWrap(p.sections.filter((s) => s !== faq)).replace('class="col prose"', 'class="col prose guide"');
      ctx.faq = faq ? colSection(faq.title, faqHtml(faq.blocks)) : '';
      ctx.cta = closingCta(p);
      break;
    }
    case '404': {
      const ul = (p.sections.flatMap((s) => s.blocks).find((b) => b.t === 'ul') || { items: [] });
      ctx.linkList = ul.items.map((i) => `<li>${inline(i)}</li>`).join('');
      ctx.ctaPair = ctaPair({ message: p.fm.wa_message || site.waDefault, service: '404' });
      ctx.notfoundTitle = p.sections[0] ? p.sections[0].title : '';
      break;
    }
    default: warn(p.file, `bilinmeyen type: ${p.type}`);
  }
  return ctx;
}

// ---------------------------------------------------------------- varliklar
const SPRITE = read(join(SRC, 'icons.svg'));
const css = [read(join(SRC, 'vendor', 'cookieconsent.css')), ...['fonts', 'tokens', 'base', 'components'].map((n) => read(join(SRC, 'css', `${n}.css`)))].join('\n');
const js = read(join(SRC, 'js', 'main.js'));
// surum ekli adres: ayni adla degisen dosya onbellekten eski gelmesin
const MEDIA_DIR = join(SRC, 'media');
const media = Object.fromEntries(readdirSync(MEDIA_DIR).map((f) => [f, `/media/${f}?v=${createHash('md5').update(readFileSync(join(MEDIA_DIR, f))).digest('hex').slice(0, 8)}`]));
const assets = { css: `/css/styles.css?v=${hash(css)}`, js: `/js/main.js?v=${hash(js)}` };

rmSync(DIST, { recursive: true, force: true });
const out = (rel, data) => { const f = join(DIST, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); };
out('css/styles.css', css);
out('js/main.js', js);

const typeLayout = { guide: 'guide', 'guide-index': 'guide', home: 'home', services: 'services', service: 'service', portfolio: 'portfolio', about: 'about', contact: 'contact', legal: 'legal', 404: '404' };
let count = 0;
for (const p of pages) {
  const ctx = buildBody(p, buildContext(p));
  ctx.content = render(layout(typeLayout[p.type] || 'legal'), ctx);
  const html = render(layout('base'), ctx);
  if (html.includes('[DOLDUR')) warn(p.file, 'yayinlanan HTML icinde [DOLDUR kaldi');
  out(p.url.endsWith('.html') ? p.url.slice(1) : join(p.url, 'index.html'), html);
  count++;
}

// statik dosyalar
const copy = (from, to) => { mkdirSync(dirname(join(DIST, to)), { recursive: true }); copyFileSync(from, join(DIST, to)); };
for (const f of readdirSync(SRC)) {
  if (/\.(ico|png|webmanifest)$|^google[0-9a-f]+\.html$/.test(f)) copy(join(SRC, f), f);
}
copy(join(SRC, 'vendor', 'cookieconsent.umd.js'), `js/${CC_FILE}`);
for (const f of readdirSync(MEDIA_DIR)) copy(join(MEDIA_DIR, f), `media/${f}`);
for (const f of readdirSync(join(SRC, 'fonts'))) copy(join(SRC, 'fonts', f), `fonts/${f}`);
for (const f of readdirSync(join(SRC, 'img'))) if (f !== 'manifest.json') copy(join(SRC, 'img', f), `img/${f}`);
for (const f of ['sitemap.xml', 'robots.txt']) {
  const p = join(ROOT, 'site', f);
  if (existsSync(p)) copy(p, f); else warn(f, 'dosya yok (copy-seo)');
}
// /index.html -> / yonlendirmesi vercel.json'da

console.log(`${count} sayfa yazildi: ${DIST}`);
if (warnings.length) {
  console.log(`\n[DOLDUR] ve uyari listesi (${warnings.length}):`);
  for (const w of warnings) console.log(' - ' + w);
}
