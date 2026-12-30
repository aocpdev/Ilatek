/* ILATEK · Agenda de servicios — portal de citas
   ---------------------------------------------------------------------
   JavaScript para el campo Custom JS / Footer Tracking Code (sin <script>).
   El bloque completo listo para Head Tracking Code está en
   ilatek-agenda-portal-head.html.

   - Crea la página del portal (sidebar + tarjeta del calendario) dentro de
     #ilatek-agenda-portal y la muestra a pantalla completa.
   - Sidebar: botón superior "Servicio de emergencia" y tab "Agendar Servicio".
     Cada uno abre su desplegable y cambia el calendario incrustado.
   - Enlaces directos por hash o query:
       #limpieza, #mantenimiento-techo,
       #limpieza-emergencia, #mantenimiento-techo-emergencia
       ?servicio=limpieza (o service=)
   - No envía formularios ni reservas: solo muestra los calendarios de GHL.
   --------------------------------------------------------------------- */

(function () {
  'use strict';

  var ROOT_ID = 'ilatek-agenda-portal';
  var FORM_EMBED_SRC = 'https://link.msgsndr.com/js/form_embed.js';
  var DEFAULT_SERVICE = 'limpieza';

  /* Logo del sitio (mismo par que usa el encabezado de Ilatek). */
  var LOGO_SRC = 'https://cdn.jsdelivr.net/gh/aocpdev/Ilatek@main/assets/optimized/ilatek-logo-256.webp';
  var LOGO_FALLBACK = 'https://assets.cdn.filesafe.space/8OxUENFVM60EKzqsTcoD/media/6ab044d04091fa65e69921f6.png';

  /* Calendarios de GoHighLevel. El src no se modifica. */
  var SERVICES = {
    'limpieza': {
      group: 'regular',
      label: 'Limpieza',
      eyebrow: 'Agendar Servicio',
      title: 'Agenda tu servicio de limpieza',
      sub: 'Elige el día y la hora que te convengan. Atendemos los 78 municipios de Puerto Rico.',
      src: 'https://link.msgsndr.com/widget/booking/6NMkd03RDmSpHggYfIDT'
    },
    'mantenimiento-techo': {
      group: 'regular',
      label: 'Mantenimiento de techo',
      eyebrow: 'Agendar Servicio',
      title: 'Agenda tu mantenimiento de techo',
      sub: 'Elige el día y la hora que te convengan. Atendemos los 78 municipios de Puerto Rico.',
      src: 'https://link.msgsndr.com/widget/booking/7eRViJ8TqF4hxTHgzjCC'
    },
    'limpieza-emergencia': {
      group: 'emergency',
      label: 'Limpieza de emergencia',
      eyebrow: 'Servicio de emergencia',
      title: 'Limpieza de emergencia',
      sub: 'Atención prioritaria para casos urgentes. Elige el día y la hora que tengas disponibles.',
      src: 'https://link.msgsndr.com/widget/booking/vMU898LXrUCkSROqGuLv'
    },
    'mantenimiento-techo-emergencia': {
      group: 'emergency',
      label: 'Mantenimiento de techo de emergencia',
      eyebrow: 'Servicio de emergencia',
      title: 'Mantenimiento de techo de emergencia',
      sub: 'Atención prioritaria para casos urgentes. Elige el día y la hora que tengas disponibles.',
      src: 'https://link.msgsndr.com/widget/booking/yslei2G9dwKCkhBRCmv8'
    }
  };

  var GROUPS = {
    emergency: {
      tabId: 'il-ag-tab-emergency',
      optsId: 'il-ag-opts-emergency',
      fallback: 'limpieza-emergencia',
      services: ['limpieza-emergencia', 'mantenimiento-techo-emergencia']
    },
    regular: {
      tabId: 'il-ag-tab-regular',
      optsId: 'il-ag-opts-regular',
      fallback: 'limpieza',
      services: ['limpieza', 'mantenimiento-techo']
    }
  };

  var ICONS = {
    bolt: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>'
  };

  function optionMarkup(id) {
    var svc = SERVICES[id];
    return '<button type="button" class="il-ag-opt" data-service="' + id + '">'
      + '<span class="il-ag-opt-dot" aria-hidden="true"></span>'
      + '<span class="il-ag-opt-txt">' + svc.label + '</span>'
      + '</button>';
  }

  function groupMarkup(groupId) {
    var group = GROUPS[groupId];
    var isEmergency = groupId === 'emergency';
    var tabClass = 'il-ag-tab' + (isEmergency ? ' il-ag-tab--emergency' : '');
    var icon = isEmergency ? ICONS.bolt : ICONS.calendar;
    var tabText = isEmergency ? 'Servicio de emergencia' : 'Agendar Servicio';

    return '<div class="il-ag-group il-ag-group--' + groupId + '">'
      + '<button type="button" class="' + tabClass + '" id="' + group.tabId + '"'
      + ' aria-expanded="false" aria-controls="' + group.optsId + '">'
      + '<span class="il-ag-tab-ico" aria-hidden="true">' + icon + '</span>'
      + '<span class="il-ag-tab-txt">' + tabText + '</span>'
      + '<span class="il-ag-chev" aria-hidden="true">' + ICONS.chevron + '</span>'
      + '</button>'
      + '<div class="il-ag-opts" id="' + group.optsId + '" role="group"'
      + ' aria-labelledby="' + group.tabId + '" hidden>'
      + group.services.map(optionMarkup).join('')
      + '</div>'
      + '</div>';
  }

  function buildMarkup() {
    return '<div class="il-ag-shell">'
      + '<aside class="il-ag-side" aria-label="Servicios de agenda">'
      + '<div class="il-ag-brand">'
      + '<img class="il-ag-logo" alt="Ilatek" width="44" height="44" decoding="async">'
      + '<span class="il-ag-brand-txt"><b>ILATEK</b><span>Agenda de servicios</span></span>'
      + '</div>'
      + '<nav class="il-ag-nav" aria-label="Elige un servicio">'
      + groupMarkup('emergency')
      + groupMarkup('regular')
      + '</nav>'
      + '<p class="il-ag-side-note">Elige un servicio para ver los días y horas disponibles.</p>'
      + '</aside>'
      + '<main class="il-ag-main">'
      + '<header class="il-ag-head">'
      + '<div class="il-ag-head-copy">'
      + '<span class="il-ag-eyebrow"><i aria-hidden="true"></i><span id="il-ag-eyebrow">Agendar Servicio</span></span>'
      + '<h1 class="il-ag-title" id="il-ag-title">Agenda tu servicio de limpieza</h1>'
      + '<p class="il-ag-sub" id="il-ag-sub">Elige el día y la hora que te convengan. Atendemos los 78 municipios de Puerto Rico.</p>'
      + '</div>'
      + '<span class="il-ag-badge" id="il-ag-badge" hidden>Atención prioritaria</span>'
      + '</header>'
      + '<section class="il-ag-card" aria-labelledby="il-ag-title">'
      + '<div class="il-ag-frame-wrap" id="il-ag-frame-wrap">'
      + '<div class="il-ag-loading" id="il-ag-loading" role="status" aria-live="polite">'
      + '<span class="il-ag-spinner" aria-hidden="true"></span>'
      + '<span>Cargando calendario…</span>'
      + '</div>'
      + '<iframe id="il-ag-frame" class="il-ag-frame" title="Calendario de citas de Ilatek"'
      + ' allow="payment" scrolling="no" loading="eager"></iframe>'
      + '</div>'
      + '</section>'
      + '</main>'
      + '</div>';
  }

  function normalizeId(value) {
    return String(value || '').replace(/^#\/?/, '').replace(/\/+$/, '').trim();
  }

  function readInitialService() {
    var fromHash = normalizeId(window.location.hash);
    if (SERVICES[fromHash]) return fromHash;
    try {
      var params = new URLSearchParams(window.location.search);
      var fromQuery = normalizeId(params.get('servicio') || params.get('service'));
      if (SERVICES[fromQuery]) return fromQuery;
    } catch (e) {}
    return DEFAULT_SERVICE;
  }

  function writeHash(id) {
    var next = '#' + id;
    if (window.location.hash === next) return;
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', next);
      } else {
        window.location.hash = id;
      }
    } catch (e) {
      try {
        window.location.hash = id;
      } catch (e2) {}
    }
  }

  function ensureFormEmbed() {
    if (document.querySelector('script[src*="link.msgsndr.com/js/form_embed.js"]')) return;
    var script = document.createElement('script');
    script.src = FORM_EMBED_SRC;
    script.type = 'text/javascript';
    script.async = true;
    (document.head || document.documentElement).appendChild(script);
  }

  function setup(root) {
    var tabs = {};
    var optsEls = {};
    var lastByGroup = {};
    var state = {
      service: null,
      group: null,
      open: 'regular'
    };

    tabs.emergency = root.querySelector('#' + GROUPS.emergency.tabId);
    tabs.regular = root.querySelector('#' + GROUPS.regular.tabId);
    optsEls.emergency = root.querySelector('#' + GROUPS.emergency.optsId);
    optsEls.regular = root.querySelector('#' + GROUPS.regular.optsId);

    var frame = root.querySelector('#il-ag-frame');
    var frameWrap = root.querySelector('#il-ag-frame-wrap');
    var eyebrow = root.querySelector('#il-ag-eyebrow');
    var title = root.querySelector('#il-ag-title');
    var sub = root.querySelector('#il-ag-sub');
    var badge = root.querySelector('#il-ag-badge');
    var optionEls = Array.prototype.slice.call(root.querySelectorAll('.il-ag-opt'));

    var logo = root.querySelector('.il-ag-logo');
    if (logo) {
      logo.onerror = function () {
        if (logo.getAttribute('data-fallback') === '1') return;
        logo.setAttribute('data-fallback', '1');
        logo.src = LOGO_FALLBACK;
      };
      logo.src = LOGO_SRC;
    }

    function render(loadFrame) {
      var svc = SERVICES[state.service];
      root.setAttribute('data-group', svc.group);
      root.setAttribute('data-service', state.service);

      eyebrow.textContent = svc.eyebrow;
      title.textContent = svc.title;
      sub.textContent = svc.sub;
      badge.hidden = svc.group !== 'emergency';

      Object.keys(GROUPS).forEach(function (groupId) {
        var tab = tabs[groupId];
        var opts = optsEls[groupId];
        var isOpen = state.open === groupId;
        var isCurrent = state.group === groupId;
        tab.classList.toggle('is-open', isOpen);
        tab.classList.toggle('is-current', isCurrent);
        tab.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        opts.hidden = !isOpen;
      });

      optionEls.forEach(function (btn) {
        var active = btn.getAttribute('data-service') === state.service;
        btn.classList.toggle('is-active', active);
        if (active) {
          btn.setAttribute('aria-current', 'true');
        } else {
          btn.removeAttribute('aria-current');
        }
      });

      frame.setAttribute('title', svc.title + ' — Ilatek');

      if (loadFrame && frame.getAttribute('data-src') !== svc.src) {
        frameWrap.classList.remove('is-loaded');
        frame.classList.remove('is-ready');
        frame.style.height = '';
        frameWrap.style.minHeight = '';
        frame.setAttribute('data-src', svc.src);
        frame.src = svc.src;
      }
    }

    function applyService(id, options) {
      options = options || {};
      var svc = SERVICES[id];
      if (!svc) return;

      var changed = state.service !== id;
      state.service = id;
      state.group = svc.group;
      lastByGroup[svc.group] = id;
      if (options.keepOpen !== true) state.open = svc.group;

      render(changed || options.forceLoad === true);
      if (changed && options.silent !== true) writeHash(id);
    }

    Object.keys(GROUPS).forEach(function (groupId) {
      tabs[groupId].addEventListener('click', function () {
        if (state.open === groupId) {
          state.open = null;
          render(false);
          return;
        }
        state.open = groupId;
        var target = lastByGroup[groupId] || GROUPS[groupId].fallback;
        if (state.service !== target) {
          applyService(target);
        } else {
          render(false);
        }
      });
    });

    optionEls.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = normalizeId(btn.getAttribute('data-service'));
        if (!SERVICES[id]) return;
        if (state.service === id) {
          state.open = SERVICES[id].group;
          render(false);
          return;
        }
        applyService(id, { keepOpen: true });
      });
    });

    frame.addEventListener('load', function () {
      if (!frame.getAttribute('data-src')) return;
      frame.classList.add('is-ready');
      frameWrap.classList.add('is-loaded');
    });

    /* El widget de GHL avisa su alto real; evitamos scroll interno. */
    window.addEventListener('message', function (event) {
      if (!frame || event.source !== frame.contentWindow) return;
      var data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch (e) {
          return;
        }
      }
      if (!data || typeof data !== 'object' || data.height == null) return;
      var height = parseInt(data.height, 10);
      if (!height || height < 360) return;
      height = Math.min(height, 6000);
      frame.style.height = height + 'px';
      frameWrap.style.minHeight = height + 'px';
    });

    window.addEventListener('hashchange', function () {
      var id = normalizeId(window.location.hash);
      if (!SERVICES[id] || id === state.service) return;
      state.open = SERVICES[id].group;
      applyService(id, { silent: true });
    });

    var initial = readInitialService();
    state.service = initial;
    state.group = SERVICES[initial].group;
    lastByGroup[state.group] = initial;
    state.open = state.group;
    root.setAttribute('data-group', state.group);
    root.setAttribute('data-service', initial);
    render(true);
  }

  function init() {
    if (document.getElementById(ROOT_ID)) return;
    if (!document.body) return;

    var root = document.createElement('div');
    root.id = ROOT_ID;
    root.className = 'il-ag';
    root.setAttribute('data-group', 'regular');
    root.setAttribute('data-service', DEFAULT_SERVICE);
    root.innerHTML = buildMarkup();
    document.body.appendChild(root);

    document.documentElement.classList.add('il-ag-lock');
    document.body.classList.add('il-ag-lock');

    setup(root);
    ensureFormEmbed();
  }

  if (window.__ilatekAgendaPortalLoaded) return;
  window.__ilatekAgendaPortalLoaded = true;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
