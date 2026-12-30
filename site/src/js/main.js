/* mertdekoratifcila.com: tek dosya, modul degil. Video, menu, mesaj hazirlayici, dialog, harita, mobil cubuk, GA4 olaylari. */
(function () {
  'use strict';
  var doc = document;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  /* ---- GA4 olaylari (istatistik izni yoksa gtag.js yuklenmez, veri gitmez) ---- */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-wa], a[data-phone]');
    if (!a || typeof window.gtag !== 'function' || !(window.CookieConsent && window.CookieConsent.acceptedCategory('analytics'))) return;
    var service = a.getAttribute('data-service') || doc.body.getAttribute('data-service') || '';
    window.gtag('event', a.hasAttribute('data-wa') ? 'whatsapp_click' : 'phone_click', { service: service });
  });

  /* ---- Acilis: telefonda video, genis ekranda gecisli fotograflar; tek dugme ikisini de durdurur ---- */
  var video = $('[data-video]'), vbtn = $('[data-video-toggle]'), ghero = $('.ghero');
  if (video && vbtn && ghero) {
    var wide = window.matchMedia('(min-width: 64em)');
    var paused = reduce;
    var apply = function () {
      ghero.classList.toggle('is-paused', paused);
      vbtn.textContent = paused ? 'Hareketi başlat' : 'Hareketi durdur';
      vbtn.setAttribute('aria-pressed', String(paused));
      var go = function (v, on) { if (!on) { v.pause(); return; } var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); };
      go(video, !paused && !wide.matches);
      $$('[data-col-src]').forEach(function (v) {
        var r = v.parentElement.getBoundingClientRect();
        if (wide.matches && !paused && !v.getAttribute('src') && r.left + r.width / 2 >= 0) v.src = v.getAttribute('data-col-src');
        go(v, wide.matches && !paused && !!v.getAttribute('src'));
      });
    };
    if (reduce) video.removeAttribute('autoplay');
    apply();
    vbtn.addEventListener('click', function () { paused = !paused; apply(); });
    if (wide.addEventListener) wide.addEventListener('change', apply);
  }

  /* ---- Menu ---- */
  var toggle = $('.nav-toggle'), nav = $('#site-nav');
  if (toggle && nav) {
    var setNav = function (open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) nav.setAttribute('data-open', ''); else nav.removeAttribute('data-open');
    };
    toggle.addEventListener('click', function () { setNav(toggle.getAttribute('aria-expanded') !== 'true'); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setNav(false); toggle.focus(); }
    });
    doc.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !nav.contains(e.target) && !toggle.contains(e.target)) setNav(false);
    });
    var mq = window.matchMedia('(min-width: 64em)');
    var onMq = function () { if (mq.matches) setNav(false); };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
  }

  /* ---- Teklif mesaji hazirlayici ---- */
  var cmp = $('[data-composer]');
  if (cmp) {
    var link = $('[data-composer-link]'), label = $('[data-composer-label]');
    var preview = $('[data-preview]', cmp);
    var tpl = cmp.getAttribute('data-template') || '';
    var whatDef = cmp.getAttribute('data-what-default') || '';
    var finDef = cmp.getAttribute('data-finish-default') || '';
    var baseLabel = cmp.getAttribute('data-base-label') || '';
    var sendLabel = cmp.getAttribute('data-send-label') || '';
    var defMsg = cmp.getAttribute('data-default-msg') || '';
    var base = link ? link.getAttribute('href').split('?text=')[0] : '';
    var sel = { what: '', finish: '' };
    var update = function () {
      var msg = (sel.what || sel.finish) && tpl
        ? tpl.replace('{what}', sel.what || whatDef).replace('{finish}', sel.finish || finDef).replace(/\s+/g, ' ').trim()
        : defMsg;
      if (link) link.setAttribute('href', base + '?text=' + encodeURIComponent(msg));
      if (label && baseLabel) label.textContent = ((sel.what || sel.finish) && sendLabel) ? sendLabel : baseLabel;
      if (preview) preview.textContent = (sel.what || sel.finish) ? '“' + msg + '”' : '';
    };
    $$('.chips', cmp).forEach(function (group) {
      var key = group.getAttribute('data-group');
      group.addEventListener('click', function (e) {
        var b = e.target.closest('button.chip');
        if (!b) return;
        var was = b.getAttribute('aria-pressed') === 'true';
        $$('button.chip', group).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        if (!was) b.setAttribute('aria-pressed', 'true');
        sel[key] = was ? '' : b.getAttribute('data-text');
        update();
      });
    });
  }

  /* ---- Portfoy dialog ---- */
  var dlg = $('#lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    var dimg = $('img', dlg), dcap = $('figcaption', dlg), opener = null;
    doc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lightbox]');
      if (!b) return;
      opener = b;
      dimg.src = b.getAttribute('data-src');
      dimg.alt = b.getAttribute('data-alt') || '';
      dcap.textContent = b.getAttribute('data-caption') || '';
      dlg.showModal();
    });
    $('[data-lightbox-close]', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  } else if (dlg) {
    $$('[data-lightbox]').forEach(function (b) { b.style.cursor = 'default'; });
  }

  /* ---- Cerez onayi: vanilla-cookieconsent (MIT), siteden sunulur ---- */
  var CC = window.CookieConsent, GA_ID = 'G-TV3BQZGJXH', gaLoaded = false;
  var allowed = function (c) { return !!(CC && CC.acceptedCategory(c)); };
  var applyConsent = function () {
    var a = allowed('analytics');
    window['ga-disable-' + GA_ID] = !a;
    if (typeof window.gtag === 'function') window.gtag('consent', 'update', { analytics_storage: a ? 'granted' : 'denied' });
    if (a && !gaLoaded) {
      gaLoaded = true;
      var s = doc.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; doc.head.appendChild(s);
    }
    doc.dispatchEvent(new CustomEvent('consent:change'));
  };
  if (CC) CC.run({
    guiOptions: {
      consentModal: { layout: window.matchMedia('(max-width: 47.99em)').matches ? 'bar inline' : 'box', position: window.matchMedia('(max-width: 47.99em)').matches ? 'bottom' : 'bottom left', equalWeightButtons: true, flipButtons: false },
      preferencesModal: { layout: 'box', equalWeightButtons: true, flipButtons: false }
    },
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: { autoClear: { cookies: [{ name: /^_ga/ }, { name: '_gid' }] } },
      maps: {}
    },
    onConsent: applyConsent,
    onChange: applyConsent,
    language: {
      default: 'tr',
      translations: {
        tr: {
          consentModal: {
            title: 'Çerez tercihiniz',
            description: 'Ziyaret istatistikleri için Google Analytics, konumu göstermek için Google Haritalar kullanıyoruz. İkisi de yalnızca izin verirseniz çalışır.',
            acceptAllBtn: 'Hepsine izin ver',
            acceptNecessaryBtn: 'Reddet',
            showPreferencesBtn: 'Tercihleri seç',
            footer: '<a href="/cerez-politikasi/">Çerez politikası</a>'
          },
          preferencesModal: {
            title: 'Çerez tercihleri',
            acceptAllBtn: 'Hepsine izin ver',
            acceptNecessaryBtn: 'Hepsini reddet',
            savePreferencesBtn: 'Seçimi kaydet',
            closeIconLabel: 'Kapat',
            sections: [
              { title: 'Gerekli', description: 'Seçiminizi hatırlamak için tek bir çerez saklanır. Kapatılamaz.', linkedCategory: 'necessary' },
              { title: 'İstatistik (Google Analytics)', description: 'Kaç kişinin hangi sayfaya baktığını ve WhatsApp ya da telefon butonuna kaç kez tıklandığını görmemizi sağlar.', linkedCategory: 'analytics' },
              { title: 'Harita (Google Haritalar)', description: 'Atölyenin konumunu sayfada harita olarak gösterir. Harita Google\'dan yüklenir ve Google çerez bırakabilir.', linkedCategory: 'maps' }
            ]
          }
        }
      }
    }
  });

  /* ---- Harita: yalnizca harita izni varsa yuklenir ---- */
  $$('[data-map]').forEach(function (m) {
    var frame = $('iframe', m), btn = $('[data-map-consent]', m);
    var sync = function () {
      if (allowed('maps')) {
        if (frame && !frame.getAttribute('src')) frame.setAttribute('src', frame.getAttribute('data-map-src'));
        m.setAttribute('data-on', '');
      } else { m.removeAttribute('data-on'); if (frame) frame.removeAttribute('src'); }
    };
    doc.addEventListener('consent:change', sync);
    sync();
    if (btn) btn.addEventListener('click', function () {
      var msg = $('[data-map-msg]', m);
      if (!CC) { if (msg) msg.hidden = false; return; }
      var cur = ((CC.getUserPreferences() || {}).acceptedCategories || []).slice();
      if (cur.indexOf('maps') < 0) cur.push('maps');
      CC.acceptCategory(cur);
      applyConsent();
    });
  });

  /* ---- Cerez ayarlari baglantisi ---- */
  $$('[data-cookie-settings]').forEach(function (b) {
    b.addEventListener('click', function () { if (CC) CC.showPreferences(); });
  });

  /* ---- Mobil eylem cubugu: CTA butonlari ya da footer gorunurken gizle ---- */
  var bar = $('[data-mbar]'), foot = $('[data-footer]');
  if (bar && 'IntersectionObserver' in window) {
    var seen = [];
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        var i = seen.indexOf(x.target);
        if (x.isIntersecting && i < 0) seen.push(x.target);
        if (!x.isIntersecting && i >= 0) seen.splice(i, 1);
      });
      var hide = seen.length > 0;
      bar.classList.toggle('is-hidden', hide);
      if (hide) { bar.setAttribute('inert', ''); bar.setAttribute('aria-hidden', 'true'); } else { bar.removeAttribute('inert'); bar.removeAttribute('aria-hidden'); }
    });
    $$('.cta-pair').forEach(function (el) { io.observe(el); });
    if (foot) io.observe(foot);
  }
})();
