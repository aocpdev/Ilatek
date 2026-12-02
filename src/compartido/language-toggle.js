/* ILATEK: interruptor ES/EN.
   Aplica el idioma a la copia bilingüe, resuelve los dos destinos del toggle y
   mantiene el usuario en el mismo subdominio/municipio. No cambia el idioma por
   prefijo de dominio: la ruta /en/ es la que decide. */
(function (w) {
  'use strict';
  if (!w.document || !w.ILATEK_LINKS) return;
  var doc = w.document, queued = false;
  var links = w.ILATEK_LINKS;
  // El idioma elegido se recuerda entre páginas; la ruta /en manda al entrar.
  function prefersEnglish() {
    try { return w.localStorage.getItem('ilatek-lang') === 'en'; } catch (e) { return false; }
  }
  function remember(value) {
    try { w.localStorage.setItem('ilatek-lang', value === 'en' ? 'en' : 'es'); } catch (e) {}
  }
  if (/^\/en(?:\/|$)/.test(w.location.pathname)) remember('en');
  function pageProtocol(url) {
    try {
      var u = new URL(url);
      if (u.hostname === w.location.hostname) return w.location.protocol + '//' + u.host + u.pathname + u.search + u.hash;
    } catch (e) {}
    return url;
  }
  function siteValue(a) {
    var root = a.closest('[data-website-url]');
    var value = root && root.getAttribute('data-website-url');
    if (!links.normalize(value)) {
      var declared = doc.querySelector('[data-website-url]');
      value = declared && declared.getAttribute('data-website-url');
    }
    if (!links.normalize(value)) {
      try { value = new URL(a.getAttribute('href')).origin; } catch (e) {}
    }
    return value;
  }
  function applyLanguage(isEn, pathIsEn) {
    var lang = isEn ? 'en' : 'es';
    w.__ilatekLang = lang;
    // El <html lang> describe el documento; el modo EN solo cambia el menú
    // cuando la página visitada todavía no tiene gemela inglesa.
    var docLang = pathIsEn ? 'en' : 'es';
    if (doc.documentElement.lang !== docLang) doc.documentElement.lang = docLang;
    var scopeRoot = isEn && !pathIsEn ? (doc.getElementById('ilatek-nav') || doc) : doc;
    // Logos, social icons and other image metadata carry their English value in
    // data-en-alt / data-en-title; they do not need a data-es/data-en text copy.
    var attrNodes = scopeRoot.querySelectorAll('[data-en-alt],[data-en-title]');
    for (var n = 0; n < attrNodes.length; n++) {
      var attrEl = attrNodes[n];
      if (isEn) {
        if (attrEl.hasAttribute('data-en-alt')) attrEl.setAttribute('alt', attrEl.getAttribute('data-en-alt'));
        if (attrEl.hasAttribute('data-en-title')) attrEl.setAttribute('title', attrEl.getAttribute('data-en-title'));
      } else {
        if (attrEl.hasAttribute('data-es-alt')) attrEl.setAttribute('alt', attrEl.getAttribute('data-es-alt'));
        if (attrEl.hasAttribute('data-es-title')) attrEl.setAttribute('title', attrEl.getAttribute('data-es-title'));
      }
    }
    var nodes = scopeRoot.querySelectorAll('[data-es][data-en]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var value = isEn ? el.getAttribute('data-en') : el.getAttribute('data-es');
      if (value == null) continue;
      var attr = el.getAttribute('data-attr');
      if (attr) {
        if (el.getAttribute(attr) !== value) el.setAttribute(attr, value);
        continue;
      }
      if (isEn && el.hasAttribute('data-en-alt') && el.getAttribute('alt') !== el.getAttribute('data-en-alt')) {
        el.setAttribute('alt', el.getAttribute('data-en-alt'));
      }
      if (isEn && el.hasAttribute('data-en-title') && el.getAttribute('title') !== el.getAttribute('data-en-title')) {
        el.setAttribute('title', el.getAttribute('data-en-title'));
      }
      // Solo hojas: los contenedores conservan su marcado y ya vienen traducidos
      // estáticamente en la página inglesa.
      if (!el.children.length && el.textContent !== value) el.textContent = value;
    }
  }
  function refreshLanguageLinks(isEn) {
    var wrap = doc.getElementById('iln-lang');
    if (!wrap) return;
    var nav = doc.getElementById('ilatek-nav');
    var ready = nav && nav.getAttribute('data-en-ready');
    if (!isEn && ready && ready !== 'all') {
      var target = links.toEnglish(w.location.pathname).split('#')[0];
      var allowed = ready.split(/\s+/).filter(Boolean);
      wrap.hidden = allowed.length > 0 && allowed.indexOf(target) < 0;
    } else {
      wrap.hidden = false;
    }
    var current = w.location.pathname + w.location.search + w.location.hash;
    var esTarget = links.toSpanish(current), enTarget = links.toEnglish(current);
    var anchors = doc.querySelectorAll('[data-ilatek-lang-link]');
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i], kind = a.getAttribute('data-ilatek-lang-link');
      var destination = kind === 'en' ? enTarget : esTarget;
      var value = siteValue(a);
      if (links.normalize(value)) {
        var url = pageProtocol(links.join(value, destination));
        if (a.getAttribute('href') !== url) a.setAttribute('href', url);
      }
      var active = (kind === 'en') === isEn;
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      var span = a.querySelector('span');
      if (span) {
        var pressed = active ? 'true' : 'false';
        if (span.getAttribute('aria-pressed') !== pressed) span.setAttribute('aria-pressed', pressed);
      }
    }
  }
  function localizeCoverageLinks(isEn) {
    if (!isEn) return;
    var anchors = doc.querySelectorAll('#ilatek-cobertura-dir a[href]');
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      try {
        var u = new URL(a.getAttribute('href'));
        // El mapa enlaza al funnel de comunidades; sus rutas internas no
        // tienen gemela inglesa. Solo el landing cambia a /en/communities.
        if (/(^|\.)comunidades\.ilatekpr\.com$/i.test(u.hostname)) continue;
        if (!/(^|\.)ilatekpr\.com$/i.test(u.hostname)) continue;
        var path = links.toEnglish(u.pathname);
        if (path !== u.pathname) {
          u.pathname = path;
          a.setAttribute('href', u.href);
        }
      } catch (e) {}
    }
  }
  function localizePagination(isEn) {
    var label = doc.querySelector('.icd-page');
    if (!label) return;
    var text = label.textContent.trim();
    var match = text.match(/^(?:Página|Page)\s+(\d+)\s+(?:de|of)\s+(\d+)$/);
    if (match) {
      var next = (isEn ? 'Page ' : 'Página ') + match[1] + (isEn ? ' of ' : ' de ') + match[2];
      if (text !== next) label.textContent = next;
      return;
    }
    if (isEn && /^0 resultados$/i.test(text)) label.textContent = '0 results';
    else if (!isEn && /^0 results$/i.test(text)) label.textContent = '0 resultados';
  }
  function refresh() {
    queued = false;
    var pathIsEn = /^\/en(?:\/|$)/.test(w.location.pathname);
    var isEn = pathIsEn || prefersEnglish();
    applyLanguage(isEn, pathIsEn);
    refreshLanguageLinks(isEn);
    localizeCoverageLinks(pathIsEn);
    localizePagination(pathIsEn);
  }
  function schedule() {
    if (!queued) {
      queued = true;
      (w.requestAnimationFrame || w.setTimeout)(refresh);
    }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', refresh, { once: true });
  else schedule();
  w.addEventListener('ilatek:values', schedule);
  w.addEventListener('ilatek:lang', schedule);
  // El clic en ES/EN fija la preferencia antes de que el enlace navegue.
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-ilatek-lang-link]');
    if (a) remember(a.getAttribute('data-ilatek-lang-link'));
  }, true);
  if (w.MutationObserver) new w.MutationObserver(schedule).observe(doc.documentElement, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['data-website-url', 'data-en-ready']
  });
})(window);
