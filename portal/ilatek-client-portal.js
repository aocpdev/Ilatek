/* =====================================================================
   ILATEK · Client Portal nativo de GoHighLevel — sonidos de clic
   ---------------------------------------------------------------------
   Dónde pegarlo:
     Sub-cuenta → Memberships → Client Portal → Settings → Branding →
     Advanced settings → Custom JavaScript.

   Qué hace:
     · Sonidos suaves de clic con Web Audio API (sin archivos ni red):
       mismo timbre y misma escala que el calendario Soft de Ilatek.
     · Funciona en los controles nuevos de la agenda (pills y tabs) y
       en los controles nativos del portal (menú, botones, enlaces,
       pestañas, campos de texto y teclado).
     · Añade un botón redondo para silenciar/activar los sonidos en la
       barra superior, junto al botón de modo claro/oscuro.
     · Recuerda la elección del usuario en localStorage.

   No toca el modo oscuro nativo (solo CSS) ni envía datos.
   No puede sonar dentro de iframes de terceros (calendario GHL).
   ===================================================================== */
(function () {
  'use strict';

  if (window.__ilPortalUi) return;
  window.__ilPortalUi = true;

  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var master = null;
  var enabled = true;
  var volume = 0.5;
  var lastKeyAt = 0;
  var toggleBtn = null;
  var mountTimer = 0;

  var STORE_KEY = 'ilatek_portal_sound';

  try {
    if (window.localStorage && window.localStorage.getItem(STORE_KEY) === 'off') enabled = false;
  } catch (err) {}

  function ensure() {
    if (!AC) return null;
    try {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = volume;
        var comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -24;
        comp.knee.value = 24;
        comp.ratio.value = 6;
        master.connect(comp);
        comp.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') {
        var p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      }
      return ctx;
    } catch (err) {
      return null;
    }
  }

  /* ---------- Timbres (misma escala Re mayor pentatónica) ---------- */

  function tone(freq, delay, dur, type, peak, glideTo) {
    var c = ensure();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function air(delay, dur, f0, f1, peak) {
    var c = ensure();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var n = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, n, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = c.createBufferSource();
    src.buffer = buf;
    var bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(f0, t0);
    bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  var fx = {
    click: function () {
      tone(587.33, 0, 0.07, 'sine', 0.12, 659.25); /* D5 → E5 */
      air(0, 0.05, 1800, 2600, 0.025);
    },
    select: function () {
      tone(739.99, 0, 0.1, 'sine', 0.12);          /* F#5 */
      tone(880.00, 0.07, 0.18, 'sine', 0.1);       /* A5 */
      tone(1174.66, 0.14, 0.24, 'sine', 0.055);    /* D6 */
      air(0.02, 0.12, 2200, 3400, 0.028);
    },
    confirm: function () {
      var notes = [587.33, 739.99, 880.00, 1174.66]; /* D5 F#5 A5 D6 */
      for (var i = 0; i < notes.length; i++) tone(notes[i], i * 0.085, 0.36, 'sine', 0.1);
      air(0.05, 0.32, 1600, 3200, 0.04);
    },
    key: function () {
      var notes = [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66];
      var f = notes[Math.floor(Math.random() * notes.length)] * (0.98 + Math.random() * 0.04);
      air(0, 0.028, 2200 + Math.random() * 700, 3200, 0.03);
      tone(f, 0, 0.03, 'triangle', 0.034, f * 0.94);
    },
    keySpace: function () {
      air(0, 0.035, 1400, 2200, 0.036);
      tone(293.66, 0, 0.05, 'sine', 0.04, 277.18);
    },
    keyBack: function () {
      air(0, 0.03, 1800, 1200, 0.03);
      tone(659.25, 0, 0.05, 'triangle', 0.03, 587.33);
    },
    keyEnter: function () {
      air(0, 0.03, 2000, 2800, 0.03);
      tone(739.99, 0, 0.06, 'sine', 0.038);
      tone(880.00, 0.04, 0.1, 'sine', 0.03);
    }
  };

  function play(name) {
    if (!enabled) return;
    var c = ensure();
    if (!c) return;
    var run = function () {
      var fn = fx[name];
      if (!fn) return;
      try { fn(); } catch (err) {}
    };
    if (c.state === 'suspended') {
      var p = c.resume();
      if (p && p.then) p.then(run).catch(function () {});
      else run();
    } else {
      run();
    }
  }

  /* ---------- Clasificación de controles ---------- */

  var ACTIONABLE = [
    'a[href]',
    'button',
    '[role="button"]',
    '[role="tab"]',
    '[role="menuitem"]',
    '[role="option"]',
    '[role="switch"]',
    'summary',
    'label[for]',
    'select',
    'input',
    'textarea',
    '[class*="cursor-pointer"]',
    '.il-agenda__pill',
    '.il-agenda__subtab'
  ].join(',');

  function isTextTarget(el) {
    if (!el || !el.tagName) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    var t = (el.getAttribute('type') || 'text').toLowerCase();
    return t === 'text' || t === 'email' || t === 'tel' || t === 'number' ||
      t === 'search' || t === 'url' || t === 'password';
  }

  function classify(el) {
    if (!el || !el.closest) return null;
    if (el.closest('.il-agenda__pill, .il-agenda__subtab, [role="tab"], .hr-tabs-tab, .n-tabs-tab')) return 'select';
    if (el.closest('button[type="submit"], input[type="submit"], .hr-button--primary, .n-button--primary-type, .cp-button--primary')) return 'confirm';
    if (el.closest('a[href], button, [role="button"], [role="menuitem"], [role="option"], [role="switch"], summary, label[for], select, input, textarea, [class*="cursor-pointer"]')) return 'click';
    return null;
  }

  function isDisabled(el) {
    var t = el && el.closest ? el.closest('button, input, select, textarea, [role="button"], [aria-disabled="true"]') : null;
    if (!t) return false;
    return !!t.disabled || t.getAttribute('aria-disabled') === 'true';
  }

  function targetElement(e) {
    var t = e.target;
    if (!t) return null;
    return t.nodeType === 1 ? t : t.parentElement;
  }

  function handleActivate(el, keyboard) {
    if (!el) return;
    if (el.closest('.il-portal-sound-toggle')) return;
    if (isDisabled(el)) return;
    var kind = classify(el);
    if (!kind) return;
    play(kind);
  }

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var el = targetElement(e);
    if (!el || !el.closest) return;
    if (el.closest('.il-portal-sound-toggle')) return;
    var hit = el.closest(ACTIONABLE);
    if (!hit) return;
    handleActivate(hit, false);
  }, true);

  /* Activación por teclado (Enter/Espacio llega como click con detail 0). */
  document.addEventListener('click', function (e) {
    if (e.detail !== 0) return;
    var el = targetElement(e);
    if (!el) return;
    var hit = el.closest(ACTIONABLE);
    if (!hit) return;
    handleActivate(hit, true);
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var el = targetElement(e);
    if (!isTextTarget(el)) return;
    var now = Date.now();
    if (now - lastKeyAt < 22) return;
    lastKeyAt = now;
    if (e.key === 'Enter') { play('keyEnter'); return; }
    if (e.key === 'Backspace') { play('keyBack'); return; }
    if (e.key === ' ' || e.key === 'Spacebar') { play('keySpace'); return; }
    if (e.key && e.key.length === 1) play('key');
  }, true);

  /* ---------- Botón de silencio en la barra superior ---------- */

  var TOGGLE_HTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4 9.6h3.1L12 5.5v13l-4.9-4.1H4z"/>'
    + '<path class="il-snd-wave" d="M15.3 9.2a4 4 0 0 1 0 5.6"/>'
    + '<path class="il-snd-wave" d="M17.8 6.8a7.5 7.5 0 0 1 0 10.4"/>'
    + '<path class="il-snd-slash" d="M4.5 4.5l15 15"/>'
    + '</svg>';

  function visibleThemeToggle() {
    var list = document.querySelectorAll('button[aria-label]');
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      var label = (b.getAttribute('aria-label') || '').toLowerCase();
      if (!/modo\s+(oscuro|claro)|modo oscuro|modo claro/.test(label)) continue;
      var r = b.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return b;
    }
    return null;
  }

  function syncToggle() {
    if (!toggleBtn) return;
    var on = !!enabled;
    var label = on ? 'Silenciar sonidos' : 'Activar sonidos';
    toggleBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', label);
    toggleBtn.setAttribute('title', label);
    if (on) toggleBtn.classList.remove('is-muted');
    else toggleBtn.classList.add('is-muted');
  }

  function persistEnabled() {
    try {
      if (window.localStorage) window.localStorage.setItem(STORE_KEY, enabled ? 'on' : 'off');
    } catch (err) {}
  }

  function setEnabled(v, fromUser) {
    enabled = !!v;
    persistEnabled();
    if (enabled && fromUser) play('click');
    syncToggle();
  }

  function mountToggle() {
    if (!document.body) return;
    var themeBtn = visibleThemeToggle();
    if (!themeBtn || !themeBtn.parentElement) return;
    if (toggleBtn && toggleBtn.isConnected && toggleBtn.nextSibling === themeBtn) {
      syncToggle();
      return;
    }
    var stale = document.querySelectorAll('.il-portal-sound-toggle');
    for (var i = 0; i < stale.length; i++) {
      if (stale[i].parentNode) stale[i].parentNode.removeChild(stale[i]);
    }
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'il-portal-sound-toggle';
    btn.innerHTML = TOGGLE_HTML;
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      setEnabled(!enabled, true);
    });
    themeBtn.parentElement.insertBefore(btn, themeBtn);
    toggleBtn = btn;
    syncToggle();
  }

  function scheduleMount() {
    if (mountTimer) return;
    mountTimer = setTimeout(function () {
      mountTimer = null;
      mountToggle();
    }, 120);
  }

  if (window.MutationObserver && document.documentElement) {
    try {
      new MutationObserver(scheduleMount).observe(document.documentElement, { childList: true, subtree: true });
    } catch (err) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountToggle);
  else mountToggle();
  setTimeout(mountToggle, 600);
  setTimeout(mountToggle, 2000);

  /* API opcional para consola y pruebas:
     IlatekPortalSound.play('click') · setEnabled(false) · setVolume(0.4) */
  window.IlatekPortalSound = {
    play: play,
    setEnabled: function (v) { setEnabled(v, false); },
    setVolume: function (v) {
      var n = Number(v);
      volume = isNaN(n) ? 0.5 : Math.max(0, Math.min(1, n));
      if (master) master.gain.value = volume;
    }
  };
})();
