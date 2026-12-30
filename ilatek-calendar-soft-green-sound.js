/* ILATEK · Soft Calendar (green) · sonidos de interfaz + fondo ambiental
   Tono suave tipo corporativo moderno para el widget de calendario de GHL.
   Usa Web Audio API: no carga archivos de audio ni hace peticiones de red.
   Escala única: Re mayor pentatónica (D, E, F#, A, B). Los pads cálidos y
   todos los sonidos de acción y de teclado salen de esas mismas notas.
   Solo presentación: no bloquea clics, no cambia datos ni el flujo de reserva. */

(function () {
  if (window.__ilatekCalSoundLoaded) return;
  window.__ilatekCalSoundLoaded = true;

  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  var ctx = null;
  var master = null;
  var opened = false;
  var enabled = true;
  var volume = 0.5;
  var lastHoverEl = null;
  var lastHoverAt = 0;
  var lastDownAt = 0;
  var lastFocusAt = 0;
  var lastKeyAt = 0;

  var SEL = '#appointment_widgets--revamp, #appointment-widgets-booking--revamp, #ghl-multi-date-picker';

  /* Preferencia del visitante: se guarda en su navegador y se recuerda al volver. */
  var STORE_KEY = 'ilatek_cal_sound';
  var TOGGLE_CLASS = 'ilatek-sound-toggle';
  var SLIDE_CLASS = 'ilatek-slide';
  try {
    if (window.localStorage && window.localStorage.getItem(STORE_KEY) === 'off') enabled = false;
  } catch (err) {}

  function ensure() {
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

  /* ---------- Fondo ambiental: pad cálido en Re mayor ---------- */

  /* Un solo acorde "hogar" (Re mayor) con octavas: D2 A2 D3 F#3 A3 D4 F#4 A4 D5.
     Cuerpo grave y medio cálido; notas agudas muy suaves para no sonar como melodía.
     Todas las notas son de la misma escala que los sonidos de los botones. */
  var PAD_CHORD = [73.42, 110.00, 146.83, 185.00, 220.00, 293.66, 369.99, 440.00, 587.33];
  var PAD_WEIGHTS = [1.15, 0.95, 1.0, 0.75, 0.85, 0.75, 0.6, 0.55, 0.45];
  /* Brillo cálido: notas de la misma tríada en la octava media-alta (D5 F#5 A5 D6),
     con volumen bajo y filtro suave para que sea un resplandor, no un lead. */
  var SHIMMER_NOTES = [587.33, 739.99, 880.00, 1174.66];
  var SHIMMER_WEIGHTS = [0.4, 0.3, 0.26, 0.16];
  /* Capa de subgraves: senos muy graves (D1, A1, D2) bajo el acorde, con su
     propio filtro de corte bajo (110 Hz) para dar cuerpo y aire cinematográfico. */
  var SUB_NOTES = [36.71, 55.00, 73.42];
  var SUB_WEIGHTS = [0.9, 0.75, 0.55];
  var SUB_CUTOFF = 110;

  /* Nivel máximo del pad: 25% más que la vez anterior (0.0256 → 0.032). */
  var PAD_LEVEL = 0.032;
  var PAD_ATTACK = 3.0;
  var PAD_HOLD = 8.5;
  var PAD_RELEASE = 4.0;
  var PAD_PERIOD = 12;

  var padOn = true;
  var padTimer = null;
  var padBus = null;
  var subFilter = null;
  var shimmer = null;

  function padBusNode() {
    var c = ensure();
    if (!c) return null;
    if (!padBus) {
      var filt = c.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 560;
      filt.Q.value = 0.4;
      var lvl = c.createGain();
      lvl.gain.value = 0.0001;
      filt.connect(lvl);
      lvl.connect(master);
      padBus = { input: filt, level: lvl };
    }
    return padBus;
  }

  /* Filtro de corte de la capa de subgraves; entra al mismo bus del pad
     para que respete el fade-in, el mute y el botón de sonido. */
  function subBusNode() {
    var c = ensure();
    var bus = padBusNode();
    if (!c || !bus) return null;
    if (!subFilter) {
      var lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = SUB_CUTOFF;
      lp.Q.value = 0.5;
      lp.connect(bus.input);
      subFilter = lp;
    }
    return subFilter;
  }

  /* Capa de brillo: senos agudos de la misma escala con trémolo muy lento. */
  function startShimmer() {
    var c = ensure();
    var bus = padBusNode();
    if (!c || !bus || shimmer) return;
    var t0 = c.currentTime;
    var out = c.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(1, t0 + 6);
    var base = c.createGain();
    base.gain.value = 0.06;
    var lfo = c.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.13;
    var lfoDepth = c.createGain();
    lfoDepth.gain.value = 0.028;
    lfo.connect(lfoDepth);
    lfoDepth.connect(base.gain);
    var lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    lp.Q.value = 0.4;
    var oscs = [];
    for (var i = 0; i < SHIMMER_NOTES.length; i++) {
      var o = c.createOscillator();
      o.type = i === 3 ? 'sine' : 'triangle';
      o.frequency.value = SHIMMER_NOTES[i];
      o.detune.value = (i % 2 === 0 ? -1 : 1) * 3;
      var g = c.createGain();
      g.gain.value = SHIMMER_WEIGHTS[i];
      var trem = c.createOscillator();
      trem.type = 'sine';
      trem.frequency.value = 0.08 + i * 0.05;
      var tremDepth = c.createGain();
      tremDepth.gain.value = SHIMMER_WEIGHTS[i] * 0.3;
      trem.connect(tremDepth);
      tremDepth.connect(g.gain);
      o.connect(g);
      g.connect(lp);
      o.start(t0);
      trem.start(t0);
      oscs.push(o, trem);
    }
    lp.connect(base);
    base.connect(out);
    out.connect(bus.level);
    lfo.start(t0);
    oscs.push(lfo);
    shimmer = { oscs: oscs, out: out };
  }

  function stopShimmer() {
    if (!shimmer) return;
    var nodes = shimmer;
    shimmer = null;
    if (ctx) {
      try { nodes.out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25); } catch (err) {}
    }
    setTimeout(function () {
      for (var i = 0; i < nodes.oscs.length; i++) {
        try { nodes.oscs[i].stop(); } catch (err) {}
      }
    }, 900);
  }

  /* Cada acorde entra y sale con rampas lentas; una sola voz limpia por nota. */
  function padChord() {
    var c = ensure();
    var bus = padBusNode();
    if (!c || !bus) return;
    var t0 = c.currentTime + 0.05;
    var end = t0 + PAD_ATTACK + PAD_HOLD;
    for (var i = 0; i < PAD_CHORD.length; i++) {
      /* Notas graves y medias con par desafinado: coro cálido y ancho. */
      var pair = i <= 4;
      var voices = pair ? 2 : 1;
      for (var v = 0; v < voices; v++) {
        var osc = c.createOscillator();
        osc.type = i < 2 ? 'sine' : 'triangle';
        osc.frequency.value = PAD_CHORD[i];
        if (pair) osc.detune.value = v === 0 ? -5 : 5;
        var g = c.createGain();
        var peak = (0.07 * PAD_WEIGHTS[i]) / voices;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + PAD_ATTACK);
        g.gain.setValueAtTime(peak, end);
        g.gain.linearRampToValueAtTime(0.0001, end + PAD_RELEASE);
        osc.connect(g);
        g.connect(bus.input);
        osc.start(t0);
        osc.stop(end + PAD_RELEASE + 0.05);
      }
    }
    /* Subgraves: misma entrada y salida lenta que el acorde, filtrados bajo 110 Hz. */
    var sub = subBusNode();
    if (sub) {
      for (var s = 0; s < SUB_NOTES.length; s++) {
        var so = c.createOscillator();
        so.type = 'sine';
        so.frequency.value = SUB_NOTES[s];
        var sg = c.createGain();
        var subPeak = 0.07 * SUB_WEIGHTS[s];
        sg.gain.setValueAtTime(0.0001, t0);
        sg.gain.linearRampToValueAtTime(subPeak, t0 + PAD_ATTACK);
        sg.gain.setValueAtTime(subPeak, end);
        sg.gain.linearRampToValueAtTime(0.0001, end + PAD_RELEASE);
        so.connect(sg);
        sg.connect(sub);
        so.start(t0);
        so.stop(end + PAD_RELEASE + 0.05);
      }
    }
  }

  function padTick() {
    if (!padOn || !enabled || !opened) return;
    var c = ensure();
    if (!c) return;
    var bus = padBusNode();
    if (!bus) return;
    padChord();
  }

  function startPad() {
    if (padTimer || !padOn || !enabled || !opened) return;
    var c = ensure();
    if (!c) return;
    var begin = function () {
      if (padTimer) return;
      var bus = padBusNode();
      if (bus) {
        bus.level.gain.cancelScheduledValues(c.currentTime);
        bus.level.gain.setValueAtTime(0.0001, c.currentTime);
        bus.level.gain.linearRampToValueAtTime(PAD_LEVEL, c.currentTime + 4);
      }
      startShimmer();
      padTick();
      padTimer = setInterval(padTick, PAD_PERIOD * 1000);
    };
    if (c.state === 'suspended') {
      var p = c.resume();
      if (p && p.then) p.then(begin).catch(function () {});
      else begin();
    } else {
      begin();
    }
  }

  function stopPad() {
    if (padTimer) {
      clearInterval(padTimer);
      padTimer = null;
    }
    stopShimmer();
    if (padBus && ctx) {
      try {
        /* Fade-out suave del pad (1.2 s) en lugar de un corte seco. */
        var now = ctx.currentTime;
        var pg = padBus.level.gain;
        var cur = Math.max(0.0001, pg.value || 0.0001);
        pg.cancelScheduledValues(now);
        pg.setValueAtTime(cur, now);
        pg.linearRampToValueAtTime(0.0001, now + 1.2);
      } catch (err) {}
    }
  }

  /* ---------- Timbres ---------- */

  /* Tono suave con entrada y salida en rampa. */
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

  /* Barrido de aire filtrado para "slide" y "open". */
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

  /* Notas de la escala: D4 293.66 · E4 329.63 · F#4 369.99 · A4 440 · B4 493.88
     D5 587.33 · E5 659.25 · F#5 739.99 · A5 880 · B5 987.77 · D6 1174.66 */
  var fx = {
    hover: function () {
      tone(880.00, 0, 0.05, 'sine', 0.045); /* A5 */
    },
    click: function () {
      tone(587.33, 0, 0.07, 'sine', 0.12, 659.25); /* D5 → E5 */
      air(0, 0.05, 1800, 2600, 0.025);
    },
    select: function () {
      tone(739.99, 0, 0.1, 'sine', 0.13);          /* F#5 */
      tone(880.00, 0.07, 0.18, 'sine', 0.11);      /* A5 */
      tone(1174.66, 0.14, 0.24, 'sine', 0.06);     /* D6 */
      air(0.02, 0.12, 2200, 3400, 0.03);
    },
    slide: function () {
      air(0, 0.26, 420, 1500, 0.08);
      tone(293.66, 0.02, 0.22, 'sine', 0.09, 369.99); /* D4 → F#4 */
    },
    open: function () {
      air(0, 0.34, 500, 1900, 0.07);
      tone(293.66, 0.03, 0.24, 'sine', 0.12);      /* D4 */
      tone(440.00, 0.13, 0.28, 'sine', 0.11);      /* A4 */
      tone(587.33, 0.23, 0.32, 'sine', 0.10);      /* D5 */
      tone(739.99, 0.34, 0.42, 'sine', 0.08);      /* F#5 */
    },
    confirm: function () {
      var notes = [587.33, 739.99, 880.00, 1174.66]; /* D5 F#5 A5 D6 */
      for (var i = 0; i < notes.length; i++) tone(notes[i], i * 0.085, 0.38, 'sine', 0.11);
      air(0.05, 0.35, 1600, 3200, 0.045);
    },
    /* Aviso suave cuando faltan campos obligatorios: A4 → F#4 → E4. */
    error: function () {
      air(0, 0.12, 700, 420, 0.035);
      tone(440.00, 0, 0.14, 'sine', 0.1, 369.99); /* A4 → F#4 */
      tone(329.63, 0.11, 0.22, 'triangle', 0.08); /* E4 */
    },
    /* Teclado suave: clic corto con nota variable de la escala pentatónica. */
    key: function () {
      var notes = [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66]; /* D5 E5 F#5 A5 B5 D6 */
      var f = notes[Math.floor(Math.random() * notes.length)] * (0.98 + Math.random() * 0.04);
      air(0, 0.028, 2200 + Math.random() * 700, 3200, 0.032);
      tone(f, 0, 0.03, 'triangle', 0.036, f * 0.94);
    },
    keySpace: function () {
      air(0, 0.035, 1400, 2200, 0.04);
      tone(293.66, 0, 0.05, 'sine', 0.05, 277.18); /* D4 */
    },
    keyBack: function () {
      air(0, 0.03, 1800, 1200, 0.032);
      tone(659.25, 0, 0.05, 'triangle', 0.032, 587.33); /* E5 → D5 */
    },
    keyEnter: function () {
      air(0, 0.03, 2000, 2800, 0.032);
      tone(739.99, 0, 0.06, 'sine', 0.04);  /* F#5 */
      tone(880.00, 0.04, 0.1, 'sine', 0.032); /* A5 */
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

  function inside(el) {
    if (!el || !el.closest) return false;
    /* El botón de sonido no dispara sonidos del widget: él controla el silencio. */
    if (el.closest('.' + TOGGLE_CLASS)) return false;
    return !!el.closest(SEL);
  }

  function isMobileView() {
    try {
      return !!(window.matchMedia && window.matchMedia('(max-width: 767px)').matches);
    } catch (err) {
      return false;
    }
  }

  /* En móvil la selección de fecha/hora suena como tecleo; el timbre (chime)
     queda reservado para el botón verde final. */
  function playKind(kind) {
    if (!kind) return;
    if (isMobileView() && (kind === 'select' || kind === 'slide' || kind === 'open')) {
      play('key');
      return;
    }
    play(kind);
  }

  function isFinalButton(el) {
    return !!(el && el.closest && el.closest('.btn-schedule, .hl_button.--primary'));
  }

  /* El formulario de GHL marca los obligatorios con data-required="true". */
  function formIsValid(el) {
    var root = (el && el.closest && el.closest(SEL)) || document;
    var fields = root.querySelectorAll('[data-required="true"], input[required], select[required], textarea[required]');
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.disabled) continue;
      var type = (f.type || '').toLowerCase();
      if (type === 'hidden' || type === 'submit' || type === 'button') continue;
      if (type === 'checkbox' || type === 'radio') {
        if (!f.checked) return false;
        continue;
      }
      if (f.offsetParent === null) continue;
      if (!String(f.value || '').replace(/\s+/g, '')) return false;
      if (f.checkValidity && !f.checkValidity()) return false;
    }
    return true;
  }

  /* En botones de reserva: confirmar si los campos están completos, avisar si faltan.
     En móvil el timbre de confirmación solo se usa en el botón verde final. */
  function submitSound(el) {
    var valid = formIsValid(el);
    if (isMobileView() && !isFinalButton(el)) {
      setTimeout(function () { play(valid ? 'key' : 'error'); }, 70);
      return;
    }
    setTimeout(function () { play(valid ? 'confirm' : 'error'); }, 70);
  }

  function classify(el) {
    if (!el || !el.closest) return null;
    if (el.closest('.vdpArrowPrev, .vdpArrowNext, .arrowPrevious, .arrowNext, .vdpPeriodControl button')) return 'slide';
    if (el.closest('.widgets-slot-block .widgets-time-slot button, .widgets-time-slot.actived, .vdpCell.selectable, .vdpCell.selected, .day-cell.selectable, .day-cell.selected, .widgets-time-slot, .duration-pill, .apply-btn, .ok-btn')) return 'select';
    if (el.closest('button[type="submit"], input[type="submit"], .form-builder--btn-submit, .btn-schedule, button.hl_button.--primary')) return 'confirm';
    if (el.closest('button, a, [role="button"], input, select, textarea')) return 'click';
    return null;
  }

  function wake() {
    opened = true;
    startPad();
  }

  /* Arranque temprano desde la precarga: el pad hace fade-in mientras carga el video.
     Si el navegador bloquea el audio sin gesto, se reintenta solo y en la primera
     interacción (toque, clic, tecla, foco) en cuanto el navegador lo permita. */
  var unlockTries = 0;
  var unlockTimer = null;

  function tryStartPendingPad() {
    if (opened && padOn && enabled && !padTimer) startPad();
  }

  function startPadEarly() {
    if (opened) return;
    opened = true;
    if (!enabled || !padOn) return;
    startPad();
    if (!unlockTimer) {
      unlockTries = 0;
      unlockTimer = setInterval(function () {
        unlockTries++;
        tryStartPendingPad();
        if (padTimer || unlockTries >= 40) {
          clearInterval(unlockTimer);
          unlockTimer = null;
        }
      }, 400);
    }
  }

  function retryPad() {
    tryStartPendingPad();
  }
  var unlockEvents = ['pointerdown', 'pointerup', 'mousedown', 'click', 'touchstart', 'touchend', 'keydown'];
  for (var ue = 0; ue < unlockEvents.length; ue++) {
    document.addEventListener(unlockEvents[ue], retryPad, { capture: true, passive: true });
  }
  window.addEventListener('focus', retryPad, true);

  document.addEventListener('pointerdown', function (e) {
    var el = e.target && e.target.nodeType === 1 ? e.target : (e.target && e.target.parentElement);
    if (!inside(el)) return;
    /* El botón deslizable no suena al tocarlo: solo al completar el deslizamiento. */
    if (el.closest && el.closest('[data-ilatek-slide="1"]')) {
      if (!opened) wake();
      return;
    }
    lastDownAt = Date.now();
    if (!opened) { wake(); playKind('open'); return; }
    var kind = classify(el);
    if (kind === 'confirm') { submitSound(el); return; }
    playKind(kind);
  }, true);

  /* Activación por teclado (Enter/Espacio) llega como click con detail 0. */
  document.addEventListener('click', function (e) {
    if (e.detail !== 0) return;
    if (!inside(e.target)) return;
    if (!opened) { wake(); playKind('open'); return; }
    var kind = classify(e.target);
    if (kind === 'confirm') { submitSound(e.target); return; }
    playKind(kind);
  }, true);

  document.addEventListener('pointerover', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var el = e.target;
    if (!inside(el) || el === lastHoverEl) return;
    if (!el.closest('.vdpCell.selectable, .widgets-time-slot, .duration-pill, button, a[href], input, select, textarea')) return;
    var now = Date.now();
    if (now - lastHoverAt < 70) return;
    lastHoverAt = now;
    lastHoverEl = el;
    play('hover');
  }, true);

  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (!inside(el) || !el.matches || !el.matches('input, select, textarea')) return;
    var now = Date.now();
    if (now - lastDownAt < 250 || now - lastFocusAt < 200) return;
    lastFocusAt = now;
    play('click');
  }, true);

  function isTextTarget(el) {
    if (!el || !el.tagName) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    var t = (el.getAttribute('type') || 'text').toLowerCase();
    return t === 'text' || t === 'email' || t === 'tel' || t === 'number' || t === 'search' || t === 'url' || t === 'password';
  }

  /* Sonidos de teclado al escribir en los campos de texto del widget. */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var el = e.target;
    if (!inside(el) || !isTextTarget(el)) return;
    var now = Date.now();
    if (now - lastKeyAt < 22) return;
    lastKeyAt = now;
    var k = e.key;
    if (k === 'Enter') { play('keyEnter'); return; }
    if (k === 'Backspace') { play('keyBack'); return; }
    if (k === ' ' || k === 'Spacebar') { play('keySpace'); return; }
    if (k && k.length === 1) play('key');
  }, true);

  /* Pausa los pads cuando la pestaña queda oculta y los reanuda al volver. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopPad();
    else if (opened && padOn && enabled) startPad();
  });

  /* ---------- Botón de sonido (silenciar / activar, recuerda la elección) ---------- */

  var TOGGLE_HTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4 9.6h3.1L12 5.5v13l-4.9-4.1H4z"/>'
    + '<path class="ilatek-snd-wave" d="M15.3 9.2a4 4 0 0 1 0 5.6"/>'
    + '<path class="ilatek-snd-wave" d="M17.8 6.8a7.5 7.5 0 0 1 0 10.4"/>'
    + '<path class="ilatek-snd-slash" d="M4.5 4.5l15 15"/>'
    + '</svg>';

  var toggleBtn = null;
  var toggleTimer = null;

  function findToggleHost() {
    return document.querySelector('#appointment_widgets--revamp .appointment_widgets--revamp--inner')
      || document.querySelector('#appointment_widgets--revamp');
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

  /* Aplica el estado, lo guarda y actualiza el botón. */
  function applyEnabled(v, fromUser) {
    enabled = !!v;
    persistEnabled();
    if (!enabled) {
      stopPad();
    } else if (fromUser) {
      opened = true;
      startPad();
      play('click');
    } else if (opened && padOn) {
      startPad();
    }
    syncToggle();
  }

  function mountToggle() {
    if (!document.body) return;
    var host = findToggleHost();
    if (!host) return;
    if (toggleBtn && toggleBtn.parentNode === host) { syncToggle(); return; }
    var stale = document.querySelectorAll('.' + TOGGLE_CLASS);
    for (var i = 0; i < stale.length; i++) {
      if (stale[i] !== toggleBtn && stale[i].parentNode) stale[i].parentNode.removeChild(stale[i]);
    }
    if (toggleBtn && toggleBtn.parentNode) toggleBtn.parentNode.removeChild(toggleBtn);
    try {
      if (window.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    } catch (err) {}
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = TOGGLE_CLASS;
    btn.innerHTML = TOGGLE_HTML;
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      applyEnabled(!enabled, true);
    });
    host.appendChild(btn);
    toggleBtn = btn;
    syncToggle();
  }

  /* ---------- Botón final deslizable (efecto 3D) ---------- */

  var SLIDE_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h13"/><path d="M13 6.5 18.5 12 13 17.5"/></svg>';

  /* Textos del botón final deslizable para este calendario. */
  var SLIDE_LABEL_TEXT = 'Agendar Cotización';
  var SLIDE_DONE_TEXT = 'Cotización Agendada';

  function mountSlider() {
    if (!document.body) return;
    var list = document.querySelectorAll('#appointment_widgets--revamp .btn-schedule, #appointment-widgets-booking--revamp .btn-schedule');
    for (var i = 0; i < list.length; i++) setupSlider(list[i]);
  }

  function setupSlider(btn) {
    if (!btn) return;
    if (btn.getAttribute('data-ilatek-slide') === '1') {
      /* GHL puede reescribir className (validación, carga): se restaura. */
      if (!btn.classList.contains(SLIDE_CLASS)) btn.classList.add(SLIDE_CLASS);
      if (typeof btn.__ilatekSync === 'function') btn.__ilatekSync();
      return;
    }

    btn.setAttribute('data-ilatek-slide', '1');
    btn.classList.add(SLIDE_CLASS);

    /* Texto visible del botón: se fija para este calendario. */
    var label = document.createElement('span');
    label.className = 'ilatek-slide-label';
    while (btn.firstChild) btn.removeChild(btn.firstChild);
    label.textContent = SLIDE_LABEL_TEXT;
    if (btn.hasAttribute('aria-label')) btn.setAttribute('aria-label', SLIDE_LABEL_TEXT);
    btn.appendChild(label);

    var fill = document.createElement('span');
    fill.className = 'ilatek-slide-fill';
    fill.setAttribute('aria-hidden', 'true');
    btn.insertBefore(fill, label);

    /* Texto que aparece al deslizar, encima de la tapa de vidrio. */
    var doneLabel = document.createElement('span');
    doneLabel.className = 'ilatek-slide-done';
    doneLabel.setAttribute('aria-hidden', 'true');
    doneLabel.textContent = SLIDE_DONE_TEXT;
    btn.appendChild(doneLabel);

    /* Tapa de vidrio del mismo verde del botón; al deslizar deja ver la luz de abajo. */
    var glass = document.createElement('span');
    glass.className = 'ilatek-slide-glass';
    glass.setAttribute('aria-hidden', 'true');
    btn.appendChild(glass);

    var handle = document.createElement('span');
    handle.className = 'ilatek-slide-handle';
    handle.setAttribute('aria-hidden', 'true');
    handle.innerHTML = SLIDE_SVG;
    btn.appendChild(handle);

    var dragging = false;
    var pointerId = null;
    var grabOffset = 0;
    var pos = 0;
    var max = 0;
    var lastW = 0;
    var completed = false;
    var resetTimer = null;

    function measure() {
      var r = btn.getBoundingClientRect();
      var hw = handle.getBoundingClientRect().width || (r.height - 10);
      max = Math.max(0, r.width - hw - 10);
      return max;
    }

    function paint(animate) {
      var ease = 'transform 0.26s cubic-bezier(.22,.8,.28,1)';
      var easeBox = 'transform 0.26s cubic-bezier(.22,.8,.28,1), width 0.26s cubic-bezier(.22,.8,.28,1)';
      var width = btn.getBoundingClientRect().width || 1;
      lastW = width;
      var hw = handle.getBoundingClientRect().width || ((btn.getBoundingClientRect().height || 56) - 10);
      var p = max ? Math.max(0, Math.min(1, pos / max)) : 0;
      handle.style.transition = animate ? ease : 'none';
      handle.style.transform = 'translateX(' + pos + 'px)';
      /* La tapa arranca en el borde izquierdo del círculo y conserva 5 px a la derecha. */
      glass.style.transition = animate ? easeBox : 'none';
      glass.style.transform = 'translateX(' + pos + 'px)';
      glass.style.setProperty('width', Math.max(hw, width - 10 - pos) + 'px', 'important');
      var easeOp = 'opacity 0.26s ease';
      label.style.transition = animate ? easeOp : 'none';
      label.style.opacity = Math.max(0, 1 - p / 0.32).toFixed(2);
      doneLabel.style.transition = animate ? easeOp : 'none';
      doneLabel.style.opacity = Math.max(0, Math.min(1, (p - 0.32) / 0.4)).toFixed(2);
      btn.style.setProperty('--il-slide-p', p.toFixed(3));
    }

    function reset(animate) {
      completed = false;
      pos = 0;
      btn.classList.remove('is-done', 'is-dragging', 'is-nudged');
      btn.removeAttribute('data-ilatek-state');
      measure();
      paint(animate);
    }

    function nudge() {
      if (completed || dragging) return;
      measure();
      btn.classList.add('is-nudged');
      pos = Math.min(max, 22);
      paint(true);
      setTimeout(function () {
        btn.classList.remove('is-nudged');
        if (!dragging && !completed) { pos = 0; paint(true); }
      }, 160);
    }

    function complete() {
      if (completed) return;
      completed = true;
      measure();
      pos = max;
      paint(true);
      btn.classList.add('is-done');
      btn.setAttribute('data-ilatek-state', 'done');
      setTimeout(function () {
        if (typeof btn.click === 'function') btn.click();
        if (resetTimer) clearTimeout(resetTimer);
        /* Si el paso no cambia (por ejemplo, faltan campos), vuelve a empezar. */
        resetTimer = setTimeout(function () {
          if (!btn.isConnected) return;
          var r = btn.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) reset(true);
        }, 1200);
      }, 140);
    }

    btn.__ilatekNudge = nudge;

    btn.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (completed || dragging) return;
      dragging = true;
      pointerId = ev.pointerId;
      try { btn.setPointerCapture(pointerId); } catch (err) {}
      measure();
      var hr = handle.getBoundingClientRect();
      grabOffset = ev.clientX - hr.left;
      if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
      btn.classList.add('is-dragging');
      pos = 0;
      paint(false);
    });

    btn.addEventListener('pointermove', function (ev) {
      if (!dragging || ev.pointerId !== pointerId) return;
      var r = btn.getBoundingClientRect();
      var next = ev.clientX - grabOffset - r.left - 5;
      pos = Math.max(0, Math.min(max, next));
      paint(false);
    });

    function endDrag(ev) {
      if (!dragging) return;
      if (ev && ev.pointerId !== undefined && ev.pointerId !== pointerId) return;
      dragging = false;
      try { btn.releasePointerCapture(pointerId); } catch (err) {}
      pointerId = null;
      btn.classList.remove('is-dragging');
      if (max > 0 && pos >= max * 0.86) complete();
      else reset(true);
    }
    btn.addEventListener('pointerup', endDrag);
    btn.addEventListener('pointercancel', endDrag);
    btn.addEventListener('lostpointercapture', function (ev) {
      if (dragging) endDrag(ev);
    });

    /* GHL cambia el ancho del botón al terminar de pintar el paso: solo se
       repinta si el ancho cambió, para no cortar animaciones por cambios de clase. */
    function syncSize() {
      var w = btn.getBoundingClientRect().width || 0;
      if (!w || Math.abs(w - lastW) <= 0.5) return;
      measure();
      if (completed) pos = max;
      else if (pos > max) pos = max;
      if (!dragging || completed) paint(false);
    }
    btn.__ilatekSync = syncSize;
    if (window.ResizeObserver) {
      try { new ResizeObserver(syncSize).observe(btn); } catch (err) {}
    }
    window.addEventListener('resize', syncSize);

    if (btn.getBoundingClientRect().width > 0) { measure(); paint(false); }
  }

  /* Un toque normal sobre el botón deslizable no envía el formulario:
     solo avanza si se completa el deslizamiento (o con teclado). */
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-ilatek-slide="1"]') : null;
    if (!t) return;
    if (ev.detail > 0) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ev.stopPropagation();
      if (typeof t.__ilatekNudge === 'function') t.__ilatekNudge();
    }
  }, true);

  function mountUi() {
    mountToggle();
    mountSlider();
  }

  function scheduleToggle() {
    if (toggleTimer) return;
    toggleTimer = setTimeout(function () { toggleTimer = null; mountUi(); }, 120);
  }

  if (window.MutationObserver && document.documentElement) {
    try {
      new MutationObserver(function () { scheduleToggle(); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    } catch (err) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUi);
  else mountUi();
  setTimeout(mountUi, 600);
  setTimeout(mountUi, 2000);

  /* Control opcional desde consola:
     IlatekCalSound.setEnabled(false) · setPad(false) · setVolume(0.3) */
  window.IlatekCalSound = {
    play: play,
    startPadFromPreload: startPadEarly,
    setPad: function (v) {
      padOn = !!v;
      if (padOn) { if (opened) startPad(); }
      else stopPad();
    },
    setEnabled: function (v) {
      applyEnabled(v, false);
    },
    setVolume: function (v) {
      var n = Number(v);
      volume = isNaN(n) ? 0.5 : Math.max(0, Math.min(1, n));
      if (master) master.gain.value = volume;
    }
  };
})();
