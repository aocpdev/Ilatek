(function (w) {
  'use strict';
  w.__ilatekLang = new RegExp('^/en(?:/|$)').test((w.location && w.location.pathname) || '') ? 'en' : 'es';
  if (w.ILATEK_LINKS) return;
  var TOKEN = '{' + '{custom_values.website_url}' + '}';
  var FALLBACK = 'https://ilatekpr.com';
  function normalize(value) {
    var raw = String(value || '').trim();
    if (!raw || raw.startsWith('/') || /[{}\s<>"'\\]/.test(raw)) return '';
    if (/^[a-z][a-z\d+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw)) return '';
    try {
      var u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
      if (u.username || u.password || u.search || u.hash || !u.hostname.includes('.')) return '';
      // Conserva http solo en el preview local; en producción todo sale https.
      if (u.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname)) u.protocol = 'https:';
      return u.origin + u.pathname.replace(/\/+$/, '');
    } catch (e) { return ''; }
  }
  function bridge() {
    if (!w.document) return '';
    // Axel's resolver owns the custom values; when it is present this contract
    // asks it instead of parsing the carrier on its own (the 7-slot paragraph
    // used to be rejected here).
    var api = w.ILATEK_BRIDGE;
    if (api && typeof api.slot === 'function') {
      var resolved = normalize(api.slot(3));
      if (resolved) return resolved;
    }
    var nodes = w.document.querySelectorAll('.dv-ghl-values, #dv-ghl-values');
    var values = [];
    for (var i = 0; i < nodes.length; i++) {
      var parts = nodes[i].textContent.split('|||DV|||');
      // 6 slots (legacy) and 7 slots (with pixel_id) are both valid carriers.
      if (parts.length < 6) continue;
      var value = normalize(parts[3]);
      if (value && values.indexOf(value) < 0) values.push(value);
    }
    return values.length === 1 ? values[0] : '';
  }
  function base(value) { return bridge() || normalize(value) || FALLBACK; }
  function join(value, pathname) {
    var root = base(value), suffix = String(pathname || '/');
    if (!suffix.startsWith('/') || suffix.startsWith('//')) return root + '/';
    // Support an existing base-path once without changing the service path.
    var prefix = new URL(root).pathname.replace(/\/$/, '');
    if (prefix && (suffix === prefix || suffix.startsWith(prefix + '/'))) return new URL(root).origin + suffix;
    return root + suffix;
  }
  function replace(text, key, value) {
    var out = String(text || '');
    if (key !== TOKEN) return out.split(key).join(value);
    var root = base(value);
    return out.split('https://' + TOKEN).join(root).split('http://' + TOKEN).join(root).split(TOKEN).join(root);
  }
  // Language of the page decides the language of every shared menu/footer link:
  // /en/... -> English twin, everything else -> Spanish. Two real slug changes
  // exist today (home root and comunidades/communities).
  var EN_SLUG = {"home":"home","airbnb-turnover":"airbnb-turnover","alfombras":"carpet-cleaning","canaletas-y-bajantes":"gutters-and-downspouts","comunidades":"communities","conocenos":"about","electrodomesticos":"appliance-cleaning","empozamiento-de-techos":"roof-ponding","garantia":"warranty","impermeabilizacion-de-techos":"roof-waterproofing","inspeccion-de-techos":"roof-inspection","inspeccion-y-mantenimiento-de-techos":"roof-inspection-and-maintenance","instalacion-y-reemplazo-de-techos":"roof-installation-and-replacement","lavado-a-presion":"pressure-washing","lavado-a-presion-techos":"roof-pressure-washing","limpieza-comercial":"commercial-cleaning","limpieza-de-mudanza":"move-in-move-out-cleaning","limpieza-de-techos-y-canaletas":"roof-and-gutter-cleaning","limpieza-estandar":"standard-cleaning","limpieza-industrial":"industrial-cleaning","limpieza-profunda":"deep-cleaning","limpieza-residencial":"residential-cleaning","mantenimiento-de-techos":"roof-maintenance","membrana-asfaltica":"asphalt-membrane","organizacion":"home-organization","politica":"privacy-policy","post-construccion":"post-construction-cleaning","recubrimiento-elastomerico":"elastomeric-coating","reparacion-de-filtraciones":"seepage-repair","reparacion-de-goteras":"leak-repair","reparacion-de-grietas-techos":"roof-crack-repair","reparacion-de-techos":"roof-repair","reparacion-post-huracan":"post-hurricane-roof-repair","resenas":"reviews","sellado-acrilico":"acrylic-sealing","sellado-de-poliuretano":"polyurethane-sealing","sellado-de-silicona":"silicone-sealing","sellado-de-techos":"roof-sealing","sellado-de-techos-comercial":"commercial-roof-sealing","sellado-de-techos-industrial":"industrial-roof-sealing","sellado-de-techos-residencial":"residential-roof-sealing","servicios":"services","servicios-techos":"roofing-services","techos":"roofing","techos-de-asfalto":"asphalt-shingle-roofs","techos-de-concreto":"concrete-roofs","techos-de-madera":"wood-roofs","techos-de-teja":"tile-roofs","techos-de-zinc":"zinc-roofs","techos-planos":"flat-roofs","techos-por-segmento":"roofing-by-property-type","terminos":"terms-and-conditions","tragaluces":"skylights","ventanas":"window-cleaning","pintura-residencial":"residential-painting","politica-de-privacidad":"privacy-policy","terminos-y-condiciones":"terms-and-conditions"};
  var ES_SLUG = {"home":"home","airbnb-turnover":"airbnb-turnover","carpet-cleaning":"alfombras","gutters-and-downspouts":"canaletas-y-bajantes","communities":"comunidades","about":"conocenos","appliance-cleaning":"electrodomesticos","roof-ponding":"empozamiento-de-techos","warranty":"garantia","roof-waterproofing":"impermeabilizacion-de-techos","roof-inspection":"inspeccion-de-techos","roof-inspection-and-maintenance":"inspeccion-y-mantenimiento-de-techos","roof-installation-and-replacement":"instalacion-y-reemplazo-de-techos","pressure-washing":"lavado-a-presion","roof-pressure-washing":"lavado-a-presion-techos","commercial-cleaning":"limpieza-comercial","move-in-move-out-cleaning":"limpieza-de-mudanza","roof-and-gutter-cleaning":"limpieza-de-techos-y-canaletas","standard-cleaning":"limpieza-estandar","industrial-cleaning":"limpieza-industrial","deep-cleaning":"limpieza-profunda","residential-cleaning":"limpieza-residencial","roof-maintenance":"mantenimiento-de-techos","asphalt-membrane":"membrana-asfaltica","home-organization":"organizacion","privacy-policy":"politica","post-construction-cleaning":"post-construccion","elastomeric-coating":"recubrimiento-elastomerico","seepage-repair":"reparacion-de-filtraciones","leak-repair":"reparacion-de-goteras","roof-crack-repair":"reparacion-de-grietas-techos","roof-repair":"reparacion-de-techos","post-hurricane-roof-repair":"reparacion-post-huracan","reviews":"resenas","acrylic-sealing":"sellado-acrilico","polyurethane-sealing":"sellado-de-poliuretano","silicone-sealing":"sellado-de-silicona","roof-sealing":"sellado-de-techos","commercial-roof-sealing":"sellado-de-techos-comercial","industrial-roof-sealing":"sellado-de-techos-industrial","residential-roof-sealing":"sellado-de-techos-residencial","services":"servicios","roofing-services":"servicios-techos","roofing":"techos","asphalt-shingle-roofs":"techos-de-asfalto","concrete-roofs":"techos-de-concreto","wood-roofs":"techos-de-madera","tile-roofs":"techos-de-teja","zinc-roofs":"techos-de-zinc","flat-roofs":"techos-planos","roofing-by-property-type":"techos-por-segmento","terms-and-conditions":"terminos","skylights":"tragaluces","window-cleaning":"ventanas","residential-painting":"pintura-residencial"};
  function swapSlug(path, map) {
    var parts = path.split('/'), i = parts.length - 1;
    if (parts[i] && map[parts[i]]) parts[i] = map[parts[i]];
    return parts.join('/') || '/';
  }
  function splitAnchor(value) {
    var i = String(value || '').indexOf('#');
    return i < 0 ? [String(value || ''), ''] : [value.slice(0, i) || '/', value.slice(i)];
  }
  // Las comunidades del mapa viven en el funnel (comunidades.ilatekpr.com),
  // no en el website: solo cambia el slug del landing (/comunidades ->
  // /en/communities). Las rutas internas del mapa se quedan en espanol.
  function isCommunityFunnel(url) {
    try { return /(^|\.)comunidades\.ilatekpr\.com$/i.test(new URL(url, w.location.href).hostname); }
    catch (e) { return false; }
  }
  // La landing se traduce; las landings internas del mapa no existen en el
  // website y viven en el funnel, asi que conservan su slug espanol.
  function isCommunityPath(path) { return /^\/comunidades\//.test(path); }
  // These are shared actions, not localized landing pages. Prefixing them with
  // /en/ would create a 404 because GHL only publishes the Spanish action page.
  var GLOBAL_PATHS = {
    '/cotizacion': 1, '/cotizacion-techos': 1, '/cotizacion-pintura': 1,
    '/reclutamiento-empleo': 1, '/reclutamiento-empleo-techos': 1, '/servico': 1
  };
  function toEnglish(pathname) {
    if (!pathname || pathname.charAt(0) !== '/') return pathname;
    var parts = splitAnchor(pathname), path = parts[0].replace(/\/+$/, '') || '/';
    if (/^\/en(?:\/|$)/.test(path)) return pathname;
    if (GLOBAL_PATHS[path] || isCommunityPath(path)) return pathname;
    path = swapSlug(path, EN_SLUG);
    return (path === '/' ? '/en/home' : '/en' + path) + parts[1];
  }
  function toSpanish(pathname) {
    if (!pathname || pathname.charAt(0) !== '/') return pathname;
    var parts = splitAnchor(pathname), path = parts[0].replace(/\/+$/, '') || '/';
    if (!/^\/en(?:\/|$)/.test(path)) return pathname;
    path = path.replace(/^\/en(?=\/|$)/, '') || '/';
    path = swapSlug(path, ES_SLUG);
    if (path === '/home') path = '/';
    return path + parts[1];
  }
  w.ILATEK_LINKS = { normalize: normalize, base: base, join: join, replace: replace, toEnglish: toEnglish, toSpanish: toSpanish };
  if (!w.document) return;
  var doc = w.document, queued = false;
  // La elección del toggle sobrevive a la navegación: con EN activo, el menú y
  // sus enlaces siguen en inglés también en las páginas de acción sin gemela.
  function prefersEnglish() {
    try { return w.localStorage.getItem('ilatek-lang') === 'en'; } catch (e) { return false; }
  }
  function refresh() {
    queued = false;
    var isEn = /^\/en(?:\/|$)/.test(w.location.pathname) || prefersEnglish();
    var nodes = doc.querySelectorAll('a[data-ilatek-path]');
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      if (isCommunityFunnel(a.getAttribute('href') || '')) continue;
      var root = a.closest('[data-website-url]');
      var value = root && root.getAttribute('data-website-url');
      if (!normalize(value)) {
        var declared = doc.querySelector('[data-website-url]');
        value = declared && declared.getAttribute('data-website-url');
      }
      // GHL may resolve the href even when the surrounding data attribute is absent.
      if (!normalize(value)) {
        try { value = new URL(a.getAttribute('href')).origin; } catch (e) {}
      }
      var path = a.getAttribute('data-ilatek-path');
      var target = isEn ? toEnglish(path) : toSpanish(path);
      // Cotización y empleo son globales: siempre https://ilatekpr.com, nunca el subdominio.
      var action = target.split('#')[0].replace(/\/+$/, '');
      var url = /^\/(?:cotizacion|cotizacion-techos|cotizacion-pintura|reclutamiento-empleo|reclutamiento-empleo-techos)$/.test(action) ? 'https://ilatekpr.com' + target : join(value, target);
      try { var u = new URL(url); if (u.hostname === w.location.hostname) url = w.location.protocol + '//' + u.host + u.pathname + u.search + u.hash; } catch (e) {}
      if (a.getAttribute('href') !== url) a.setAttribute('href', url);
    }
  }
  function schedule() {
    if (!queued) { queued = true; (w.requestAnimationFrame || w.setTimeout)(refresh); }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', refresh, { once: true });
  else schedule();
  // The bridge resolves as soon as the values exist; re-run then, not on a timer.
  w.addEventListener('ilatek:values', schedule);
  // One observer shared across menu/footer/page, including late GHL bridge values.
  if (w.MutationObserver) new w.MutationObserver(schedule).observe(doc.documentElement, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['data-website-url', 'data-ilatek-path']
  });
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-ilatek-anchor]');
    if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    var id = a.getAttribute('data-ilatek-anchor');
    var target = id && doc.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
})(window);
