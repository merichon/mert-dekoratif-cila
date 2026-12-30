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
  return `<div class="faq">${out.map((d) => `<details><summary>${inline(d.q)}</summary><div class="faq__a">${blocksHtml(d.a)}</div></details>`).join('')}</div>`;
}
const proseSection = (s) => `<h2>${inline(s.title)}</h2>\n${blocksHtml(s.blocks)}`;
const proseWrap = (secs, cls = '') => secs.length ? `<section class="section section--prose ${cls}"><div class="wrap"><div class="prose">${secs.map(proseSection).join('\n')}</div></div></section>` : '';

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
const POS = { 'ceviz-masa': '60% 60%', 'mutfak-dolabi': '50% 45%', 'panjur-lake': '25% 50%', 'yesil-lake-konsol': '50% 55%', 'klasik-kanepe': '50% 45%' };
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
const ctaPair = (o) => `<div class="cta-pair">${ctaWa(o)}${ctaPhone({ variant: o.variant, service: o.service })}</div>`;

const serviceRow = (sp, i, blurbs) => P('service-row', {
  url: sp.url, n: String(i + 1).padStart(2, '0'), name: sp.name,
  text: blurbs[sp.url] || sp.fm.lede || '', pos: pos(sp.fm.image),
  picture: picture(sp.fm.image || 'ceviz-masa', { sizes: '(min-width: 48em) 144px, 72px', where: sp.file }),
});
// "[Ad](/url): aciklama" maddelerinden satir aciklamalari
function collectBlurbs() {
  const out = {}; const rowSections = new Set();
  for (const p of [byType('services')[0], byType('home')[0]].filter(Boolean)) {
    for (const s of p.sections) {
      const ul = s.blocks.find((b) => b.t === 'ul');
      if (!ul) continue;
      let n = 0;
      for (const it of ul.items) {
        const m = it.match(/^\[([^\]]+)\]\(([^)]+)\):\s*(.+)$/);
        if (m && serviceByKey[m[2].split('/').filter(Boolean).pop()]) { if (!out[m[2]]) out[m[2]] = cap(m[3]); n++; }
      }
      if (n >= 3) rowSections.add(s);
    }
  }
  return { blurbs: out, rowSections };
}
const { blurbs, rowSections } = collectBlurbs();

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
  const svc = serviceByKey[(w.service || '').split('/').filter(Boolean).pop()];
  const tags = (filled(w.finish) ? `<div><dt>${esc(UI.surface.toLocaleUpperCase('tr'))}</dt><dd>${esc(w.finish)}</dd></div>` : '')
    + (svc ? `<div><dt>${esc(UI.service.toLocaleUpperCase('tr'))}</dt><dd>${esc(svc.name)}</dd></div>` : '');
  const wa = `<a class="work__more" href="${waLink(w.wa_message || site.waDefault)}" target="_blank" rel="noopener" data-wa data-service="${esc(whereTag)}">${esc(UI.similar)}<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-arrow"/></svg></a>`;
  return P('work-item', { title: w.title, alt: w.alt || w.title, full: fullWebp(key), pos: pos(key), tags, wa,
    picture: picture(key, { sizes: '(min-width: 64em) 21rem, (min-width: 40em) 45vw, 92vw', alt: w.alt || w.title, where: 'portfolyo.json' }) });
}
function processHtml(steps, note) {
  const n = steps.length;
  const lis = steps.map((s, i) => `<li class="layer${i === n - 1 ? ' koyu-panel' : ''}"><span class="layer__n tnum" aria-hidden="true">${i + 1}</span><span class="layer__t">${inline(s)}</span></li>`).join('');
  return render(partial('process'), { ...G, steps: lis, note: note ? inline(note) : '' });
}
function stepsFrom(section) {
  if (!section) return null;
  const ol = section.blocks.find((b) => b.t === 'ol');
  if (!ol) return null;
  const note = section.blocks.filter((b) => b.t === 'p').map((b) => b.text).join(' ');
  return { steps: ol.items, note };
}
const processBlock = (section, title) => {
  const st = stepsFrom(section);
  if (!st) return '';
  return `<section class="section"><div class="wrap"><h2 class="sec-title">${esc(title)}</h2>${processHtml(st.steps, st.note)}</div></section>`;
};
const sectionBy = (p, ...slugs) => p.sections.find((s) => slugs.includes(s.slug));

function closingCta(p, title, text) {
  return `<section class="section"><div class="wrap"><div class="cta-panel koyu-panel"><h2>${esc(title)}</h2>${text ? `<p class="lede">${esc(text)}</p>` : ''}${ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key })}</div></div></section>`;
}
const crumbs = (items) => P('breadcrumb', { items: items.map((c, i) => i === items.length - 1
  ? `<li><span aria-current="page">${esc(c.name)}</span></li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`).join('') });
const pageHead = (p, extra = '') => `<div class="wrap page-head"><p class="eyebrow">${esc(site.serviceArea)}</p><h1>${esc(p.fm.h1)}</h1><p class="lede">${esc(p.fm.lede)}</p>${extra}</div>`;
const heroFig = (p, sizes) => `<figure class="kapak"><div class="ph" style="--pos:${pos(p.fm.image)}">${picture(p.fm.image || 'ceviz-masa', { sizes, priority: true, alt: p.fm.image_alt || '', where: p.file })}</div></figure>`;
const svcHero = (p) => `<div class="wrap svc-hero"><div><p class="eyebrow">${esc(site.serviceArea)}</p><h1>${esc(p.fm.h1)}</h1><p class="lede">${esc(p.fm.lede)}</p>${ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key })}</div>${heroFig(p, '(min-width: 48em) 40vw, 92vw')}</div>`;
const extraProse = (p, used) => p.sections.filter((s) => !used.has(s));

// ---------------------------------------------------------------- sayfa baglamlari
function buildContext(p) {
  const ctx = { ...G, page: p, pageKey: p.key, serviceKey: p.key, title: p.fm.title, description: p.fm.description,
    h1: p.fm.h1, lede: p.fm.lede, noindex: p.type === '404', canonical: p.type === '404' ? '' : BASE + p.url,
    ogImage: `${BASE}/img/og-ceviz-masa.jpg`, cssUrl: assets.css, jsUrl: assets.js, ccUrl: `/js/${CC_FILE}`, sprite: SPRITE,
    navItems: nav(navItems, p.url), footerNav: nav([{ label: 'Ana sayfa', href: '/' }, ...navItems], p.url === '/' ? '/' : p.url).replace(/ aria-current="page"/g, ''),
    footerServices, footerLinks, waHref: waLink(p.fm.wa_message || site.waDefault), preload: '', lightbox: '', content: '' };
  ctx.footerNav = navItems.map((i) => `<li><a href="${i.href}">${esc(i.label)}</a></li>`).join('');
  // JSON-LD
  const ld = [JSON.stringify(schemaObj)];
  if (p.type === 'service') {
    ld.push(JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: UI.home, item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: UI.services, item: BASE + '/hizmetler/' },
      { '@type': 'ListItem', position: 3, name: p.name, item: BASE + p.url }] }));
  }
  ctx.jsonld = ld.map((j) => `<script type="application/ld+json">${j.replace(/</g, '\\u003c')}</script>`).join('\n');
  if (['home', 'service', 'services', 'about'].includes(p.type) && p.fm.image) {
    const k = imgKey(p.fm.image, p.file);
    const sizes = p.type === 'home' ? '100vw' : '(min-width: 48em) 40vw, 92vw';
    ctx.preload = `<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset(k, 'avif')}" imagesizes="${sizes}" fetchpriority="high">`;
  }
  return ctx;
}

const layouts = {};
const layout = (t) => (layouts[t] ??= read(join(SRC, 'layouts', `${t}.html`)));

function buildBody(p, ctx) {
  const used = new Set();
  const works = worksRaw.map((w) => ({ ...w, svc: (w.service || '').split('/').filter(Boolean).pop() }));
  switch (p.type) {
    case 'home': {
      const c = site.composer || {};
      const chips = (arr) => (arr || []).map((o) => { const x = typeof o === 'string' ? { label: o, text: o } : o; return `<button class="chip" type="button" aria-pressed="false" data-text="${esc(x.text ?? x.label)}">${esc(x.label)}</button>`; }).join('');
      const msg = p.fm.wa_message || site.waDefault;
      ctx.heroPicture = picture(p.fm.image || 'ceviz-masa', { sizes: '100vw', priority: true, alt: 'Boya kabininde cilalı ceviz masalar', where: p.file });
      ctx.heroPos = pos(p.fm.image);
      ctx.heroCta = ctaPair({ message: msg, label: c.buttonLabel || UI.whatsapp, service: p.key, attrs: ' data-composer-link', labelAttrs: ' data-composer-label' });
      ctx.composer = c.what ? P('wa-composer', { template: c.template, whatDefault: c.whatDefault || '', finishDefault: c.finishDefault || '', buttonLabel: c.buttonLabel || UI.whatsapp,
        defaultMsg: msg, sendLabel: UI.composerSend, title: c.title, whatLabel: c.whatLabel, finishLabel: c.finishLabel, whatChips: chips(c.what), finishChips: chips(c.finish) }) : '';
      ctx.servicesTitle = p.fm.services_title || UI.services;
      ctx.servicesText = p.fm.services_text || '';
      ctx.serviceRows = servicePages.map((s, i) => serviceRow(s, i, blurbs)).join('');
      ctx.matGlossTitle = p.fm.mat_gloss_title || '';
      ctx.matTitle = p.fm.mat_title || UI.mat; ctx.matText = p.fm.mat_text || '';
      ctx.glossTitle = p.fm.gloss_title || UI.gloss; ctx.glossText = p.fm.gloss_text || '';
      ctx.matPicture = picture('mutfak-dolabi', { sizes: '(min-width: 48em) 40rem, 92vw', alt: 'Beyaz ipek mat lake mutfak dolabı', where: 'home' });
      ctx.matPos = pos('mutfak-dolabi');
      ctx.portfolioTitle = p.fm.portfolio_title || UI.allWorks;
      const picks = works.slice(0, 3);
      ctx.pick = picks.map((w, i) => { const k = imgKey(w.image, 'portfolyo.json');
        return `<figure class="kapak ${i === 0 ? 'pick__big' : ''}"><div class="ph" style="--pos:${pos(k)}">${picture(k, { sizes: i === 0 ? '(min-width: 48em) 40rem, 92vw' : '(min-width: 48em) 28rem, 46vw', alt: w.alt || w.title, where: 'portfolyo.json' })}</div><figcaption>${esc(w.title)}</figcaption></figure>`; }).join('');
      ctx.allWorksLabel = UI.allWorks;
      ctx.grainStrip = P('grain-strip', { picture: picture('ceviz-masa-serit', { sizes: '100vw', where: 'home' }) });
      const procSec = p.sections.find((s) => s.blocks.some((b) => b.t === 'ol'));
      ctx.processBlock = processBlock(procSec, p.fm.process_title || (procSec && procSec.title) || '');
      ctx.workshopTitle = p.fm.workshop_title || '';
      const wsec = sectionBy(p, 'atolye');
      ctx.workshopText = wsec ? blocksHtml(wsec.blocks) : '';
      ctx.visitTitle = p.fm.visit_title || UI.visitTitle; ctx.visitText = p.fm.visit_text || UI.visitText;
      ctx.mapBox = mapBox;
      ctx.openMapLink = `<a class="btn btn--ghost btn--compact" href="${mapOpen}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-pin"/></svg><span>${esc(UI.openMap)}</span></a>`;
      ctx.requestLocation = ctaWa({ message: UI.requestLocationMessage, label: UI.requestLocation, variant: 'compact', service: p.key });
      ctx.directionsLink = `<a class="btn btn--ghost btn--compact" href="${directions}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-pin"/></svg><span>${esc(UI.directions)}</span></a>`;
      ctx.nap = P('nap', {});
      break;
    }
    case 'services': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: p.name || p.fm.h1 }]);
      ctx.svcHero = svcHero(p);
      const rs = [...rowSections][0];
      ctx.rowsTitle = rs ? rs.title : '';
      ctx.serviceRows = servicePages.map((s, i) => serviceRow(s, i, blurbs)).join('');
      if (rs) used.add(rs);
      ctx.prose = proseWrap(extraProse(p, used));
      ctx.cta = closingCta(p, p.fm.h1, '');
      break;
    }
    case 'service': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: UI.services, url: '/hizmetler/' }, { name: p.name }]);
      ctx.svcHero = svcHero(p);
      const apply = sectionBy(p, 'nerelere-uygulanir');
      const how = sectionBy(p, 'nasil-calisiyoruz');
      const faq = sectionBy(p, 'sik-sorulanlar', 'sik-sorulan-sorular');
      [apply, how, faq].forEach((s) => s && used.add(s));
      ctx.apply = apply ? `<section class="section section--tint"><div class="wrap"><h2 class="sec-title">${esc(apply.title)}</h2>${(() => { const ul = apply.blocks.find((b) => b.t === 'ul'); const rest = apply.blocks.filter((b) => b !== ul); return (ul ? `<ul class="apply-list">${ul.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>` : '') + (rest.length ? `<div class="prose" style="margin-top:var(--s-5)">${blocksHtml(rest)}</div>` : ''); })()}</div></section>` : '';
      const extras = extraProse(p, used);
      let ex = '';
      extras.forEach((s, i) => {
        ex += proseWrap([s]);
      });
      ctx.extras = ex;
      const mine = works.filter((w) => w.svc === p.key);
      ctx.works = mine.length ? `<section class="section"><div class="wrap"><h2 class="sec-title">${esc(UI.portfolioTitle || 'Atölyeden işler')}</h2><div class="works">${mine.map((w) => workItem(w, p.key)).join('')}</div></div></section>` : '';
      if (mine.length) ctx.lightbox = render(partial('lightbox'), G);
      ctx.process = how ? (stepsFrom(how) ? processBlock(how, how.title) : proseWrap([how])) : '';
      ctx.faq = faq ? `<section class="section section--tint"><div class="wrap"><h2 class="sec-title">${esc(faq.title)}</h2>${faqHtml(faq.blocks)}<div style="margin-top:var(--s-6)">${ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key })}</div></div></section>` : '';
      ctx.others = `<section class="section"><div class="wrap"><h2 class="sec-title">${esc(UI.otherServices)}</h2><ul class="link-list link-list--wide">${servicePages.filter((s) => s !== p).map((s) => `<li><a href="${s.url}"><span>${esc(s.name)}</span><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-arrow"/></svg></a></li>`).join('')}</ul></div></section>`;
      ctx.cta = closingCta(p, p.fm.h1, '');
      break;
    }
    case 'portfolio': {
      ctx.pageHead = pageHead(p, ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key }));
      const groups = servicePages.map((s) => ({ s, items: works.filter((w) => w.svc === s.key) })).filter((g) => g.items.length);
      ctx.groups = groups.map((g) => `<section class="works-group"><h2>${esc(g.s.name)}</h2><div class="works">${g.items.map((w) => workItem(w, g.s.key)).join('')}</div></section>`).join('');
      ctx.lightbox = render(partial('lightbox'), G);
      ctx.prose = proseWrap(p.sections, 'section--tint');
      break;
    }
    case 'about': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: p.fm.h1 }]);
      ctx.pageHead = pageHead(p, ctaPair({ message: p.fm.wa_message || site.waDefault, service: p.key }));
      ctx.figs = ['ceviz-masa', 'yesil-lake-konsol'].map((k) => `<figure class="kapak"><div class="ph" style="--pos:${pos(k)}">${picture(k, { sizes: '(min-width: 40em) 45vw, 92vw', alt: k === 'ceviz-masa' ? 'Boya kabininde cilalı ceviz masalar' : 'Boya kabininde zeytin yeşili lake konsol', where: 'about' })}</div></figure>`).join('');
      ctx.prose = proseWrap(p.sections);
      ctx.nap = P('nap', {});
      ctx.directionsLink = `<a class="btn btn--ghost btn--compact" href="${directions}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-pin"/></svg><span>${esc(UI.directions)}</span></a>`;
      break;
    }
    case 'contact': {
      ctx.breadcrumb = crumbs([{ name: UI.home, url: '/' }, { name: p.fm.h1 }]);
      ctx.pageHead = pageHead(p);
      ctx.phoneList = phones.map((ph) => `<li><a class="kapak" href="tel:${esc(ph.e164)}" data-phone data-service="${p.key}"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-phone"/></svg>${esc(ph.display)}</a></li>`).join('');
      ctx.waBtn = ctaWa({ message: p.fm.wa_message || site.waDefault, service: p.key });
      ctx.directionsLink = `<a class="btn btn--ghost" href="${directions}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-pin"/></svg><span>${esc(UI.directions)}</span></a>`;
      ctx.emailLine = email ? `<p><a href="mailto:${esc(email)}">${esc(email)}</a></p>` : '';
      ctx.instaLine = instagram ? `<p><a href="${esc(instagram)}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false" style="display:inline;vertical-align:-.3em;margin-right:.4rem"><use href="#i-instagram"/></svg>${esc(UI.instagram)}</a></p>` : '';
      ctx.map = mapBox;
      ctx.openMapLink = `<a class="btn btn--ghost" href="${mapOpen}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-pin"/></svg><span>${esc(UI.openMap)}</span></a>`;
      ctx.prose = proseWrap(p.sections);
      break;
    }
    case 'legal': {
      ctx.pageHead = pageHead(p);
      ctx.prose = `<div class="wrap legal-body"><div class="prose">${p.sections.map(proseSection).join('\n')}</div></div>`;
      break;
    }
    case '404': {
      const ul = (p.sections.flatMap((s) => s.blocks).find((b) => b.t === 'ul') || { items: [] });
      ctx.linkList = ul.items.map((i) => `<li>${inline(i).replace(/^<a (.*?)>(.*?)<\/a>$/, `<a $1><span>$2</span><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-arrow"/></svg></a>`)}</li>`).join('');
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
const assets = { css: `/css/styles.css?v=${hash(css)}`, js: `/js/main.js?v=${hash(js)}` };

rmSync(DIST, { recursive: true, force: true });
const out = (rel, data) => { const f = join(DIST, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); };
out('css/styles.css', css);
out('js/main.js', js);

const typeLayout = { home: 'home', services: 'services', service: 'service', portfolio: 'portfolio', about: 'about', contact: 'contact', legal: 'legal', 404: '404' };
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
