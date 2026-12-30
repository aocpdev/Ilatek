/* =====================================================================
   ILATEK · Agenda de citas para el Client Portal de GoHighLevel
   ---------------------------------------------------------------------
   Dónde pegarlo:
     Sub-cuenta → Memberships → Client Portal → Settings → Branding →
     Advanced settings → Custom JavaScript.

   Qué hace (solo en /appointments/book):
     · Sustituye el listado nativo de calendarios por 3 pills:
       Servicio de limpieza, Mantenimiento de techo y
       Servicio de emergencia (roja).
     · Servicio de limpieza y Mantenimiento de techo abren sus tabs
       Diagnóstico / Servicio con el calendario correspondiente.
     · Servicio de emergencia abre sus tabs Servicio de limpieza /
       Mantenimiento de techo con el calendario de emergencia.
     · Las URLs antiguas /appointments/book/<calendarId> de los 6
       calendarios usados se envían a su categoría y tab.
     · El iframe del calendario crece a su altura real (sin scroll
       interno) y la página no salta al cambiar de tab.

   No toca otras páginas del portal. No crea citas ni envía datos.
   ===================================================================== */
(function () {
  'use strict';

  if (window.__ilPortalAgenda) return;
  window.__ilPortalAgenda = true;

  var EMBED_ORIGIN = 'https://api.leadconnectorhq.com';
  var EMBED_BASE = EMBED_ORIGIN + '/widget/booking/';
  var FORM_EMBED_SRC = 'https://link.msgsndr.com/js/form_embed.js';
  var BOOK_RE = /^\/appointments\/book\/?$/;
  var LEGACY_RE = /^\/appointments\/book\/([A-Za-z0-9]+)\/?$/;

  var CATS = [
    {
      key: 'limpieza',
      label: 'Servicio de limpieza',
      emergency: false,
      defaultTab: 'servicio',
      tabs: [
        { key: 'diagnostico', label: 'Diagnóstico', calendar: 'i5HZobZjuSZcDl43qgOG', title: 'Agenda tu Diagnóstico - Limpieza' },
        { key: 'servicio', label: 'Servicio', calendar: '6NMkd03RDmSpHggYfIDT', title: 'Agenda tu Servicio de Limpieza' }
      ]
    },
    {
      key: 'techos',
      label: 'Mantenimiento de techo',
      emergency: false,
      defaultTab: 'servicio',
      tabs: [
        { key: 'diagnostico', label: 'Diagnóstico', calendar: 'wM8KQhsYjEQAo0HbNGIh', title: 'Agenda tu Diagnóstico - Mantenimiento de techo' },
        { key: 'servicio', label: 'Servicio', calendar: '7eRViJ8TqF4hxTHgzjCC', title: 'Agenda tu Servicio - Mantenimiento de techo' }
      ]
    },
    {
      key: 'emergencia',
      label: 'Servicio de emergencia',
      emergency: true,
      defaultTab: 'limpieza',
      tabs: [
        { key: 'limpieza', label: 'Servicio de limpieza', calendar: 'vMU898LXrUCkSROqGuLv', title: 'Servicio de Limpieza de Emergencia' },
        { key: 'techos', label: 'Mantenimiento de techo', calendar: 'yslei2G9dwKCkhBRCmv8', title: 'Mantenimiento de techo de Emergencia' }
      ]
    }
  ];

  /* URL antigua (/appointments/book/<calendarId>) → categoría-tab */
  var LEGACY = {
    '6NMkd03RDmSpHggYfIDT': 'limpieza-servicio',
    'i5HZobZjuSZcDl43qgOG': 'limpieza-diagnostico',
    '7eRViJ8TqF4hxTHgzjCC': 'techos-servicio',
    'wM8KQhsYjEQAo0HbNGIh': 'techos-diagnostico',
    'vMU898LXrUCkSROqGuLv': 'emergencia-limpieza',
    'yslei2G9dwKCkhBRCmv8': 'emergencia-techos'
  };

  var state = {
    cat: 'limpieza',
    tabByCat: { limpieza: 'servicio', techos: 'servicio', emergencia: 'limpieza' }
  };

  var host = null;
  var parts = null;
  var panels = {};
  var frameWindows = new Map();
  var updateTimer = 0;
  var cachedContact = null;
  var contactReady = false;
  var internalHistory = false;
  var resizerState = 'idle';
  var resizerQueue = [];
  var resizerSettled = false;

  function byKey(key) {
    for (var i = 0; i < CATS.length; i++) {
      if (CATS[i].key === key) return CATS[i];
    }
    return CATS[0];
  }

  function defaultTabFor(cat) {
    return cat.defaultTab || cat.tabs[0].key;
  }

  function tabFor(cat, key) {
    for (var i = 0; i < cat.tabs.length; i++) {
      if (cat.tabs[i].key === key) return cat.tabs[i];
    }
    return cat.tabs[0];
  }

  /* ---------------------------------------------------------------
     URLs antiguas de un solo calendario
     --------------------------------------------------------------- */
  function handleLegacy() {
    var m = location.pathname.match(LEGACY_RE);
    if (m && Object.prototype.hasOwnProperty.call(LEGACY, m[1])) {
      location.replace('/appointments/book?servicio=' + LEGACY[m[1]]);
      return true;
    }
    return false;
  }

  /* ---------------------------------------------------------------
     Datos del cliente conectado (para prellenar el calendario)
     --------------------------------------------------------------- */
  function readContact() {
    if (contactReady) return cachedContact;
    contactReady = true;
    try {
      var el = document.getElementById('__NUXT_DATA__');
      if (!el || !el.textContent) return null;
      var arr = JSON.parse(el.textContent);
      if (!Array.isArray(arr)) return null;
      var user = null;
      for (var i = 0; i < arr.length; i++) {
        var v = arr[i];
        if (v && typeof v === 'object' && !Array.isArray(v) &&
            'email' in v && 'fullName' in v && 'contactId' in v) {
          user = v;
          break;
        }
      }
      if (!user) return null;
      var val = function (x) {
        return (typeof x === 'number' && x >= 0 && x < arr.length) ? arr[x] : x;
      };
      var contactId = val(user.contactId);
      var email = val(user.email);
      var fullName = String(val(user.fullName) || '').trim();
      if (!contactId || !email) return null;
      var nameParts = fullName.split(/\s+/).filter(Boolean);
      var firstName = nameParts.shift() || '';
      var lastName = nameParts.join(' ');
      cachedContact = {
        contactId: String(contactId),
        email: String(email),
        firstName: firstName,
        lastName: lastName
      };
      return cachedContact;
    } catch (e) {
      return null;
    }
  }

  function buildEmbedUrl(calendar) {
    var params = new URLSearchParams();
    params.set('hl_booking_source', 'client_portal');
    var c = readContact();
    if (c) {
      params.set('contact_id', c.contactId);
      params.set('first_name', c.firstName);
      params.set('last_name', c.lastName);
      params.set('email', c.email);
    }
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) params.set('timezone', tz);
    } catch (e) {}
    var lang = (document.documentElement.lang || 'es').split('-')[0] || 'es';
    params.set('lang', lang);
    return EMBED_BASE + encodeURIComponent(calendar) + '?' + params.toString();
  }

  /* ---------------------------------------------------------------
     Altura real del iframe (sin scroll interno)
     --------------------------------------------------------------- */
  function parseHeight(data) {
    if (typeof data === 'string') {
      if (data.indexOf('[iFrameSizer]') === 0) {
        var pieces = data.slice('[iFrameSizer]'.length).split(':');
        var ih = parseInt(pieces[1], 10);
        if (ih > 0) return ih;
      } else if (data.indexOf('highlevel.setHeight') !== -1) {
        try {
          var parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed[1] && typeof parsed[1].height === 'number') {
            return parsed[1].height;
          }
        } catch (e) {}
      }
    } else if (data && typeof data === 'object') {
      if (typeof data.height === 'number') return data.height;
      if (Array.isArray(data) && data[1] && typeof data[1].height === 'number') {
        return data[1].height;
      }
    }
    return 0;
  }

  function setFrameHeight(iframe, height) {
    var px = Math.round(height);
    if (px < 240 || px > 20000) return;
    iframe.style.height = px + 'px';
    iframe.setAttribute('data-il-height', String(px));
  }

  window.addEventListener('message', function (ev) {
    if (ev.origin !== EMBED_ORIGIN) return;
    var iframe = frameWindows.get(ev.source);
    if (!iframe) return;
    /* Con iFrameResize activo, él manda la altura. Esto es solo respaldo. */
    if (iframe.getAttribute('data-iframe-resizer-initialized') === 'true') return;
    var h = parseHeight(ev.data);
    if (h) setFrameHeight(iframe, h);
  });

  /* ---------------------------------------------------------------
     form_embed.js de GHL: mide la altura real de cada calendario.
     Se carga antes de crear los iframes para que su escaneo inicial
     no oculte los calendarios.
     --------------------------------------------------------------- */
  function whenResizerReady(cb) {
    if (typeof window.iFrameResize === 'function') {
      resizerState = 'ready';
      cb();
      return;
    }
    if (resizerState === 'failed') {
      cb();
      return;
    }
    resizerQueue.push(cb);
    if (resizerState === 'loading') return;
    resizerState = 'loading';

    var settled = false;
    var settle = function (ok) {
      if (settled) return;
      settled = true;
      resizerState = ok ? 'ready' : 'failed';
      var list = resizerQueue;
      resizerQueue = [];
      for (var i = 0; i < list.length; i++) {
        try { list[i](); } catch (e) {}
      }
    };

    var existing = document.querySelector('script[src*="form_embed.js"]');
    if (existing) {
      existing.addEventListener('load', function () { settle(typeof window.iFrameResize === 'function'); });
      existing.addEventListener('error', function () { settle(false); });
      window.setTimeout(function () { settle(typeof window.iFrameResize === 'function'); }, 3000);
      return;
    }

    var s = document.createElement('script');
    s.src = FORM_EMBED_SRC;
    s.async = true;
    s.id = 'il-agenda-form-embed';
    s.addEventListener('load', function () { settle(typeof window.iFrameResize === 'function'); });
    s.addEventListener('error', function () { settle(false); });
    (document.head || document.documentElement).appendChild(s);
    window.setTimeout(function () { settle(typeof window.iFrameResize === 'function'); }, 3500);
  }

  function initResizer(iframe) {
    if (typeof window.iFrameResize !== 'function') return;
    try {
      window.iFrameResize({
        log: false,
        checkOrigin: false,
        enablePublicMethods: true,
        scrolling: true,
        autoResize: true,
        sizeWidth: false,
        sizeHeight: true,
        heightCalculationMethod: 'offset',
        maxHeight: 2600
      }, iframe);
    } catch (e) {}
  }

  /* ---------------------------------------------------------------
     Estado de tabs y URL (?servicio=limpieza-servicio)
     --------------------------------------------------------------- */
  function readDeepLink() {
    var v = '';
    try {
      var sp = new URLSearchParams(location.search);
      v = sp.get('servicio') || sp.get('service') || '';
    } catch (e) {}
    if (!v && location.hash) {
      try { v = decodeURIComponent(location.hash.replace(/^#/, '')); } catch (e) { v = ''; }
    }
    if (!v) return;
    for (var i = 0; i < CATS.length; i++) {
      var cat = CATS[i];
      if (v === cat.key) {
        state.cat = cat.key;
        state.tabByCat[cat.key] = defaultTabFor(cat);
        return;
      }
      for (var j = 0; j < cat.tabs.length; j++) {
        if (v === cat.key + '-' + cat.tabs[j].key) {
          state.cat = cat.key;
          state.tabByCat[cat.key] = cat.tabs[j].key;
          return;
        }
      }
    }
  }

  function updateUrl() {
    try {
      var url = new URL(location.href);
      url.searchParams.set('servicio', state.cat + '-' + state.tabByCat[state.cat]);
      internalHistory = true;
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      internalHistory = false;
    } catch (e) {
      internalHistory = false;
    }
  }

  /* La página no debe saltar al cambiar de tab */
  function keepScroll(fn) {
    var main = document.getElementById('cp-main-content');
    var y = main ? main.scrollTop : window.scrollY;
    var x = window.scrollX;
    fn();
    if (main) {
      main.scrollTop = y;
    } else {
      window.scrollTo(x, y);
    }
  }

  /* ---------------------------------------------------------------
     DOM de la agenda
     --------------------------------------------------------------- */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildHost() {
    host = el('div', 'il-agenda');
    host.id = 'il-agenda-cp';

    var pills = el('div', 'il-agenda__pills');
    pills.setAttribute('role', 'tablist');
    pills.setAttribute('aria-label', 'Categorías de servicio');

    CATS.forEach(function (cat) {
      var btn = el('button', 'il-agenda__pill' + (cat.emergency ? ' il-agenda__pill--emergency' : ''), cat.label);
      btn.type = 'button';
      btn.dataset.cat = cat.key;
      btn.id = 'il-agenda-pill-' + cat.key;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', 'false');
      btn.setAttribute('aria-controls', 'il-agenda-card');
      btn.addEventListener('click', function () {
        keepScroll(function () { selectCategory(cat.key); });
      });
      pills.appendChild(btn);
    });

    var card = el('div', 'il-agenda__card');
    card.id = 'il-agenda-card';
    var subtabs = el('div', 'il-agenda__subtabs');
    subtabs.setAttribute('role', 'tablist');
    subtabs.setAttribute('aria-label', 'Tipo de cita');
    var panelsWrap = el('div', 'il-agenda__panels');

    card.appendChild(subtabs);
    card.appendChild(panelsWrap);
    host.appendChild(pills);
    host.appendChild(card);

    parts = { pills: pills, card: card, subtabs: subtabs, panelsWrap: panelsWrap };
  }

  function selectCategory(key) {
    if (state.cat === key) return;
    state.cat = key;
    apply();
    updateUrl();
  }

  function selectTab(catKey, tabKey) {
    if (state.tabByCat[catKey] === tabKey) return;
    state.tabByCat[catKey] = tabKey;
    apply();
    updateUrl();
  }

  function createPanel(cat, tab, key) {
    var panel = el('div', 'il-agenda__panel is-inactive');
    panel.id = 'il-agenda-panel-' + key;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'il-agenda-subtab-' + key);
    panel.setAttribute('aria-hidden', 'true');

    var iframe = document.createElement('iframe');
    iframe.id = 'il-agenda-calendar-' + key;
    iframe.className = 'il-agenda__iframe';
    iframe.title = 'Calendario: ' + tab.title;
    iframe.setAttribute('scrolling', 'no');
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allowfullscreen', '');
    iframe.style.height = '860px';
    iframe.src = buildEmbedUrl(tab.calendar);

    panel.appendChild(iframe);
    parts.panelsWrap.appendChild(panel);

    var entry = { panel: panel, iframe: iframe };
    panels[key] = entry;
    if (iframe.contentWindow) frameWindows.set(iframe.contentWindow, iframe);
    initResizer(iframe);
    return entry;
  }

  function apply() {
    if (!host || !parts) return;
    var cat = byKey(state.cat);
    var tab = tabFor(cat, state.tabByCat[cat.key] || defaultTabFor(cat));
    state.tabByCat[cat.key] = tab.key;

    var pillNodes = parts.pills.querySelectorAll('.il-agenda__pill');
    for (var p = 0; p < pillNodes.length; p++) {
      var on = pillNodes[p].dataset.cat === cat.key;
      pillNodes[p].classList.toggle('is-active', on);
      pillNodes[p].setAttribute('aria-selected', on ? 'true' : 'false');
      pillNodes[p].tabIndex = on ? 0 : -1;
    }

    parts.card.classList.toggle('il-agenda__card--emergency', !!cat.emergency);

    /* Reconstruir los tabs de la categoría activa */
    parts.subtabs.textContent = '';
    cat.tabs.forEach(function (t) {
      var key = cat.key + '-' + t.key;
      var b = el('button', 'il-agenda__subtab', t.label);
      b.type = 'button';
      b.id = 'il-agenda-subtab-' + key;
      b.dataset.tab = t.key;
      b.setAttribute('role', 'tab');
      var selected = t.key === tab.key;
      b.classList.toggle('is-active', selected);
      b.setAttribute('aria-selected', selected ? 'true' : 'false');
      b.setAttribute('aria-controls', 'il-agenda-panel-' + key);
      b.tabIndex = selected ? 0 : -1;
      b.addEventListener('click', function () {
        keepScroll(function () { selectTab(cat.key, t.key); });
      });
      parts.subtabs.appendChild(b);
    });

    /* Ocultar todos los paneles existentes (sin display:none) */
    Object.keys(panels).forEach(function (key) {
      var entry = panels[key];
      entry.panel.classList.add('is-inactive');
      entry.panel.classList.remove('is-active');
      entry.panel.setAttribute('aria-hidden', 'true');
    });

    /* Crear (si hace falta) y mostrar solo el panel activo.
       Si form_embed.js aún no está listo, no se crea el iframe todavía. */
    var activeKey = cat.key + '-' + tab.key;
    var activeEntry = panels[activeKey];
    if (!activeEntry && resizerSettled) activeEntry = createPanel(cat, tab, activeKey);
    if (activeEntry) {
      activeEntry.panel.classList.remove('is-inactive');
      activeEntry.panel.classList.add('is-active');
      activeEntry.panel.removeAttribute('aria-hidden');
    }
  }

  /* ---------------------------------------------------------------
     Montaje / desmontaje según la ruta
     --------------------------------------------------------------- */
  function teardown() {
    document.body.classList.remove('il-agenda-on');
    if (host && host.parentNode) host.parentNode.removeChild(host);
    host = null;
    parts = null;
    panels = {};
    frameWindows.clear();
    resizerSettled = false;
  }

  function mount(view) {
    buildHost();
    readDeepLink();
    view.appendChild(host);
    document.body.classList.add('il-agenda-on');

    resizerSettled = false;
    whenResizerReady(function () {
      resizerSettled = true;
      if (host && parts) apply();
    });
    apply();
  }

  function update() {
    if (handleLegacy()) return;

    if (!BOOK_RE.test(location.pathname)) {
      if (host || document.body.classList.contains('il-agenda-on')) teardown();
      return;
    }

    var view = document.querySelector('.book-appointment-view-root');
    if (!view) return;

    if (!host || !view.contains(host)) {
      if (host && host.parentNode) host.parentNode.removeChild(host);
      host = null;
      parts = null;
      panels = {};
      frameWindows.clear();
      mount(view);
    }
    if (!document.body.classList.contains('il-agenda-on')) {
      document.body.classList.add('il-agenda-on');
    }
  }

  function schedule() {
    if (updateTimer) return;
    updateTimer = window.setTimeout(function () {
      updateTimer = 0;
      update();
    }, 80);
  }

  function onLocationChange() {
    if (internalHistory) return;
    readDeepLink();
    if (host) apply();
    schedule();
  }

  function start() {
    if (handleLegacy()) return;
    readDeepLink();
    update();

    var target = document.getElementById('__nuxt') || document.body;
    new MutationObserver(schedule).observe(target, { childList: true, subtree: true });

    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);

    ['pushState', 'replaceState'].forEach(function (name) {
      var original = history[name];
      history[name] = function () {
        var result = original.apply(this, arguments);
        schedule();
        return result;
      };
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
