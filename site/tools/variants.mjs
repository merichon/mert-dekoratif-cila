// Örnek sürümleri üretir: site/dist -> site/dist-variants (yalnız yerel karşılaştırma; yayına girmez).
// Kullanım: node site/build.mjs && node site/tools/variants.mjs
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(site, 'dist'), out = join(site, 'dist-variants');
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });
cpSync(join(site, 'variants', 'variants.css'), join(out, 'css', 'variants.css'));
cpSync(join(site, 'variants', 'img'), join(out, 'img', 'yeni'), { recursive: true });
const MAN = JSON.parse(readFileSync(join(site, 'variants', 'img', 'manifest.json'), 'utf8'));
const img = (name, alt, sizes, eager) => { const m = MAN[name], big = Math.max(...m.widths);
  return `<img src="/img/yeni/${name}-${big}.webp" srcset="${m.widths.map(w => `/img/yeni/${name}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}" width="${m.w}" height="${m.h}" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`; };
const tile = (href, name, alt, title, text) => `<a class="gtile" href="${href}">${img(name, alt, '(min-width: 48em) 50vw, 100vw')}<span class="gtile__ov"><span class="gtile__name">${title}</span><span class="gtile__text">${text}</span><span class="gtile__see">İncele</span></span></a>`;
const shot = (name, alt, cap) => `<figure class="gshot">${img(name, alt, '(min-width: 48em) 33vw, 50vw')}<figcaption>${cap}</figcaption></figure>`;
// G Vitrin: ana sayfanın ayrı gövdesi. Metinler content/ altındaki onaylı metinlerden; yeni iddia yok.
const gmain = ({ wa, tel, nap, links }) => `
<main id="gmain" class="gmain" tabindex="-1">
<section class="ghero"><picture><source media="(max-width: 47.99em)" srcset="${MAN['g-acilis-dikey'].widths.map(w => `/img/yeni/g-acilis-dikey-${w}.webp ${w}w`).join(', ')}" sizes="100vw">${img('g-acilis', 'Panjur kapaklı, mat lake banyo dolabı', '100vw', true)}</picture></section>
<section class="gintro">
<h1>Buca, İzmir'de lake cila ve mobilya boyama atölyesi</h1>
<p>Mutfak dolabı, masa, kapı ve klasik mobilyaları kendi atölyemizde, boya kabininde uyguluyoruz. Fotoğrafını WhatsApp'tan gönderin, size dönelim.</p>
<div class="cta-pair">${wa}${tel}</div>
</section>
<section class="gsec">
<h2 class="gtitle"><span>Hizmetler</span></h2>
<div class="gtiles">
${tile('/hizmetler/lake-cila/', 'g-lake', 'Beyaz lake mutfak dolapları', 'Lake cila', 'Düz, kapalı bir yüzey istiyorsanız. İpek mat ya da high gloss.')}
${tile('/hizmetler/ahsap-cila-vernik/', 'g-ahsap', 'Parlak cilalı ceviz masa tablası', 'Ahşap cila ve doğal vernik', 'Ahşabın damarı görünsün istiyorsanız.')}
${tile('/hizmetler/mobilya-boyama-yenileme/', 'g-boyama', 'Yeşil lake TV ünitesi, atölyede', 'Mobilya boyama ve yenileme', 'Eski mobilyanın rengi, kaplaması ya da yüzeyi yıprandıysa.')}
${tile('/hizmetler/ozel-renk-patina-varak/', 'g-ozel', 'Petrol mavisi patinalı klasik konsol', 'Özel renk, patina ve varak', 'Belirli bir ton ya da antik görünüm istiyorsanız.')}
</div>
</section>
<section class="gsec">
<h2 class="gtitle"><span>Mat ve parlak</span></h2>
<div class="gtiles">
${tile('/hizmetler/lake-cila/', 'g-mat', 'Kemerli kapaklı, ipek mat lake dolap', 'İpek mat', 'Parlamaz, yüzey yumuşak görünür.')}
${tile('/hizmetler/ahsap-cila-vernik/', 'g-gloss', 'Işığı yansıtan high gloss ahşap yüzey', '<span lang="en">High gloss</span>', 'Ayna gibi parlar ve rengi derin gösterir.')}
</div>
</section>
<section class="gsec">
<h2 class="gtitle"><span>Atölyeden seçki</span></h2>
<div class="gshots">
${shot('g-is-konsol', 'Arkadan aydınlatmalı duvar konsolu, koyu lake', 'Işıklı duvar konsolu')}
${shot('g-is-banyo', 'Mat lake banyo dolabı ve lavabo', 'Banyo dolabı')}
${shot('g-is-kutuk', 'Parlak cilalı kütük sehpa', 'Kütük sehpa, parlak cila')}
${shot('g-is-gardirop', 'Beyaz lake gardırop kapakları', 'Lake gardırop')}
${shot('g-is-yesil', 'Yeşil lake sehpa ve kutular', 'Yeşil lake takım')}
${shot('g-is-sandalye', 'Petrol mavisi patinalı sandalye iskeletleri', 'Patinalı sandalyeler')}
</div>
<p class="gmore"><a class="gbtn" href="/portfolyo/">Tüm işler</a></p>
</section>
<section class="gsec gatolye">
<h2 class="gtitle"><span>Katman katman</span></h2>
<div class="gatolye__in">
${img('g-kabin', 'Boya kabininde masa tablalarına cila uygulaması', '(min-width: 48em) 40vw, 100vw')}
<div>
<ol class="gsteps"><li>Fotoğraf gönderin ve teklif alın.</li><li>Söküm, zımpara ve hazırlık.</li><li>Astar.</li><li>Son kat: ipek mat, high gloss veya vernik.</li></ol>
<p>Süre ve kat sayısı işe göre değişir. Fotoğrafa bakarak söylüyoruz.</p>
<p><a class="gbtn" href="/hakkimizda/">Atölye hakkında</a></p>
</div>
</div>
</section>
<section class="gsec gvisit">
<h2 class="gtitle"><span>Atölyeye gelin</span></h2>
${nap}
<div class="cta-pair">${links}</div>
</section>
</main>`;

const FONT = 'https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@1,62..125,700..900&family=Bodoni+Moda:ital,opsz,wght@0,6..96,500..700;1,6..96,500&family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Hanken+Grotesk:wght@300..800&family=Newsreader:opsz,wght@6..72,400..600&family=Schibsted+Grotesk:wght@600..900&display=swap';
const NAMES = { a: 'A Ceviz', b: 'B Sade', c: 'C Kabin', d: 'D High gloss', e: 'E Dergi', f: 'F Kartela', g: 'G Vitrin' };
const HEAD = `<script>(function(){var k=${JSON.stringify(Object.keys(NAMES))},v=new URLSearchParams(location.search).get('v')||localStorage.getItem('ornek-v');v=k.indexOf(v)>-1?v:'a';document.documentElement.dataset.v=v;try{localStorage.setItem('ornek-v',v)}catch(_){}})()</script>`;
const BAR = `<script>(function(){var n=${JSON.stringify(NAMES)},h=document.documentElement,b=document.createElement('div');b.className='vbar';b.setAttribute('role','group');b.setAttribute('aria-label','Örnek sürüm');b.innerHTML='<span>Örnek sürüm</span>'+Object.keys(n).map(function(k){return '<button type="button" data-k="'+k+'">'+n[k]+'</button>'}).join('');function s(){[].forEach.call(b.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',String(x.dataset.k===h.dataset.v))})}b.addEventListener('click',function(e){var x=e.target.closest('button');if(!x)return;h.dataset.v=x.dataset.k;try{localStorage.setItem('ornek-v',x.dataset.k)}catch(_){ }s()});s();document.body.prepend(b)})()</script>`;
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });

let n = 0;
for (const file of walk(out)) {
  let h = readFileSync(file, 'utf8');
  h = h.replace(/(<link rel="stylesheet" href="\/css\/styles\.css)/, `<link rel="stylesheet" href="${FONT}">\n$1`);
  h = h.replace(/(<link rel="stylesheet" href="\/css\/styles\.css[^>]*>)/, `$1\n<link rel="stylesheet" href="/css/variants.css">\n${HEAD}`);
  h = h.replace(/<meta name="robots"[^>]*>/, '').replace('</title>', '</title>\n<meta name="robots" content="noindex">');
  h = h.replace('</body>', `${BAR}\n</body>`);

  // Ana sayfa: teklif hazırlayıcıyı açılıştan çıkar, kendi bölümüne taşı.
  const m = h.match(/\s*<div class="composer js-only"[\s\S]*?<p class="composer__preview"[^>]*><\/p>\s*<\/div>/);
  if (m) {
    const hero = h.match(/<a class="btn btn--wa btn--primary"[^>]*data-composer-link[^>]*>[\s\S]*?<\/a>/);
    h = h.replace(m[0], '');
    h = h.replace(/ data-composer-link/, '').replace(/<span data-composer-label>/, '<span>');
    const title = (m[0].match(/<p class="composer__title">([\s\S]*?)<\/p>/) || [])[1] || '';
    const body = m[0].replace(/<p class="composer__title">[\s\S]*?<\/p>/, '').replace('class="composer js-only"', 'class="composer composer--section js-only"')
      .replace(/<\/div>\s*$/, `<div class="cta-pair">${hero ? hero[0] : ''}</div></div>`);
    const section = `\n<section class="section js-only">\n<div class="wrap">\n<div class="sec-head"><h2>${title}</h2></div>${body}\n</div>\n</section>\n`;
    const at = h.lastIndexOf('<section class="section section--tint">');
    h = h.slice(0, at) + section + h.slice(at);
    const nap = (h.match(/<address class="nap">[\s\S]*?<\/address>/) || [''])[0];
    const links = (h.match(/<div class="visit__info">[\s\S]*?<div class="cta-pair">([\s\S]*?)<\/div>\s*<\/div>/) || ['', ''])[1];
    const wa = hero ? hero[0].replace(/ data-composer-link/, '').replace(/<span data-composer-label>/, '<span>') : '';
    const tel = (h.match(/<a class="btn btn--ghost btn--primary" href="tel:[\s\S]*?<\/a>/) || [''])[0];
    h = h.replace('</main>', '</main>' + gmain({ wa, tel, nap, links }));
  }
  writeFileSync(file, h);
  n++;
}
console.log(`ornekler: ${n} sayfa -> ${out}`);
