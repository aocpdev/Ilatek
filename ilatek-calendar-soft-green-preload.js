/* ILATEK · Soft Calendar (green) · precarga con WebP animado del logo ILATEK
   Sin elemento <video>: la tarjeta muestra el WebP animado (960×540, bucle de
   4 s) con la esfera y el logo originales. Si el WebP no carga, se usa la
   esfera 3D dibujada por código (WebGL + shader GLSL, con respaldo en CSS).
   Solo suena el pad de Web Audio, que arranca en el mismo instante en que
   arranca la animación. El video no reproduce su pista de audio.
   Se puede omitir con un clic o un toque. No cambia datos ni estilos del
   widget. */

(function () {
  if (window.__ilatekCalPreloadLoaded) return;
  window.__ilatekCalPreloadLoaded = true;

  /* Solo la página suelta usa la tarjeta a 100vh. Dentro de un iframe el alto
     lo manda el contenedor: así no hay bucle de altura ni scroll automático. */
  try {
    var framed = false;
    try { framed = window.self !== window.top; } catch (err) { framed = true; }
    document.documentElement.classList.add(framed ? 'ilatek-cal-embedded' : 'ilatek-cal-standalone');
  } catch (err) {}

  /* WebP animado del loader (archivo subido a GHL). Se muestra dentro de la
     tarjeta; si falla la carga, la precarga usa automáticamente la esfera 3D
     dibujada por código. window.IlatekLoaderWebp permite sobrescribir la URL
     en la vista previa local. */
  var WEBP_DEFAULT = 'https://files.leadconnectorhq.com/file/6b32f0a764d9377c05eb6e79/ilatek-loader-ball.webp';
  var WEBP = (typeof window.IlatekLoaderWebp === 'string' && window.IlatekLoaderWebp ? window.IlatekLoaderWebp : WEBP_DEFAULT).replace(/^\s+|\s+$/g, '');
  var SEL = '#appointment_widgets--revamp, #appointment-widgets-booking--revamp';
  var SPIN_MS = 4000;
  var ROUND_MS = 4050;
  var MIN_SHOW = 4000;
  var MAX_WAIT = 9000;

  /* Logo ILATEK aproximado en SVG: casa/robot con hoja verde + palabra ILATEK. */
  var LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">'
    + '<g fill="none" stroke="#14265c" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">'
    + '<path d="M128 26 L206 78 L206 148 L172 166 L172 108 L128 82 L84 108 L84 166 L50 148 L50 78 Z"/>'
    + '</g>'
    + '<rect x="98" y="96" width="60" height="48" rx="16" fill="#14265c"/>'
    + '<circle cx="116" cy="119" r="5.2" fill="#ffffff"/>'
    + '<circle cx="140" cy="119" r="5.2" fill="#ffffff"/>'
    + '<path d="M128 139 C128 128 136 122 146 125 C143 136 136 142 128 142 Z" fill="#1fa455"/>'
    + '<path d="M128 142 L128 154" stroke="#1fa455" stroke-width="5.5" stroke-linecap="round"/>'
    + '<text x="128" y="234" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="42" font-weight="800" letter-spacing="6.5" fill="#14265c">ILATEK</text>'
    + '</svg>';
  var LOGO_URI = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LOGO_SVG);

  /* Mismos tonos claros del tema: casi blanco con un punto de gris. */
  var CSS = ''
    + '#ilatek-calendar-preload{position:fixed;top:0;right:0;bottom:0;left:0;width:100%;height:100%;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 95% at 50% 42%,#f7f7f7 0%,#f3f3f3 52%,#ededed 100%);opacity:1;transition:opacity .5s ease,visibility .5s ease}'
    + '#ilatek-calendar-preload.ilp-hide{opacity:0;visibility:hidden;pointer-events:none}'
    + '#ilatek-calendar-preload .ilp-card{--ilp-b:clamp(88px,29vw,138px);position:relative;width:min(84vw,440px);height:min(47.25vw,247.5px);max-height:100%;aspect-ratio:16/9;background:radial-gradient(125% 135% at 50% 26%,#fcfcfc 0%,#f3f3f3 50%,#e3e3e3 100%);border:1px solid rgba(255,255,255,.8);border-radius:32px;box-shadow:-6px -6px 16px rgba(255,255,255,.9),8px 12px 28px rgba(99,103,107,.20);overflow:hidden;display:flex;align-items:center;justify-content:center}'
    + '#ilatek-calendar-preload .ilp-card:before{content:"";position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(to bottom,rgba(120,126,123,0) 0%,rgba(120,126,123,.10) 100%);pointer-events:none}'
    + '#ilatek-calendar-preload .ilp-world{position:relative;width:var(--ilp-b);height:calc(var(--ilp-b) * 1.14);margin-top:-2%}'
    + '#ilatek-calendar-preload .ilp-stage{position:absolute;left:0;top:0;width:var(--ilp-b);height:var(--ilp-b);animation:ilp-float 3.2s ease-in-out infinite;will-change:transform}'
    + '#ilatek-calendar-preload .ilp-canvas{position:absolute;top:0;left:0;width:100%;height:100%;display:block}'
    + '#ilatek-calendar-preload .ilp-shadow{position:absolute;left:50%;bottom:0;width:76%;height:13%;transform:translateX(-50%);background:radial-gradient(ellipse at center,rgba(56,68,63,.36) 0%,rgba(56,68,63,.16) 46%,rgba(56,68,63,0) 72%);filter:blur(3px);animation:ilp-shadow 3.2s ease-in-out infinite;pointer-events:none;will-change:transform,opacity}'
    + '#ilatek-calendar-preload .ilp-card.ilp-webp{background:#f1f1f1}'
    + '#ilatek-calendar-preload .ilp-card.ilp-webp:before{display:none}'
    + '#ilatek-calendar-preload .ilp-card.ilp-webp .ilp-world{display:none}'
    + '#ilatek-calendar-preload .ilp-webp-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}'
    + '#ilatek-calendar-preload .ilp-webp-still{position:absolute;inset:0;background-position:center;background-size:cover;background-repeat:no-repeat}'
    + '#ilatek-calendar-preload .ilp-fallback{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 32% 26%,#ffffff 0%,#fcfcfc 18%,#f0f1f0 40%,#dfe3e1 65%,#c9cfcc 85%,#b6bdb9 100%);box-shadow:inset -10px -12px 22px rgba(84,96,91,.30),inset 8px 10px 18px rgba(255,255,255,.94),0 16px 26px rgba(70,82,78,.18);overflow:hidden;display:flex;align-items:center;justify-content:center;perspective:620px}'
    + '#ilatek-calendar-preload .ilp-fallback:after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 30% 23%,rgba(255,255,255,.8) 0%,rgba(255,255,255,0) 26%);box-shadow:inset -5px -7px 14px rgba(60,70,66,.18),inset 4px 5px 12px rgba(255,255,255,.75);pointer-events:none}'
    + '#ilatek-calendar-preload .ilp-fallback img{position:relative;z-index:1;width:68%;height:auto;display:block;animation:ilp-logo-spin 4s linear infinite;transform-style:preserve-3d;backface-visibility:hidden;-webkit-backface-visibility:hidden}'
    + '@keyframes ilp-float{0%,100%{transform:translateY(5%)}50%{transform:translateY(-7%)}}'
    + '@keyframes ilp-shadow{0%,100%{transform:translateX(-50%) scale(1);opacity:.95}50%{transform:translateX(-50%) scale(.78);opacity:.52}}'
    + '@keyframes ilp-logo-spin{0%{transform:rotateY(0deg)}100%{transform:rotateY(360deg)}}'
    + '@media (max-width:480px){#ilatek-calendar-preload .ilp-card{border-radius:26px}}'
    + '@media (prefers-reduced-motion: reduce){#ilatek-calendar-preload{transition:none}#ilatek-calendar-preload .ilp-stage,#ilatek-calendar-preload .ilp-shadow,#ilatek-calendar-preload .ilp-fallback img{animation:none}}';

  var VERT = 'attribute vec2 aPos;varying vec2 vUv;void main(){vUv=aPos;gl_Position=vec4(aPos,0.0,1.0);}';

  var FRAG = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'varying vec2 vUv;',
    'uniform sampler2D uTex;',
    'uniform float uAngle;',
    'uniform float uHasTex;',
    'void main(){',
    /* Silueta circular de la esfera (deja ~6% de margen en el stage). */
    '  float rN = length(vUv);',
    '  if (rN > 0.94) discard;',
    '  float alpha = 1.0 - smoothstep(0.922, 0.94, rN);',
    /* Cámara en perspectiva: rayo desde (0,0,3.4) a través del píxel. */
    '  float camD = 3.4;',
    '  float scl = 1.1131;',
    '  vec3 O = vec3(0.0, 0.0, camD);',
    '  vec3 D = vec3(vUv * scl, -camD);',
    '  float a = dot(D, D);',
    '  float c = camD * camD - 1.0;',
    '  float disc = camD * camD * camD * camD - a * c;',
    '  if (disc <= 0.0) discard;',
    '  float t = (camD * camD - sqrt(disc)) / a;',
    '  vec3 N = normalize(O + t * D);',
    /* Giro 3D alrededor de un eje inclinado ~11.3° hacia la derecha: el logo
       queda centrado de frente y de espaldas, y traza un arco al girar. */
    '  vec3 k = normalize(vec3(0.20, 1.0, 0.0));',
    '  float ca = cos(uAngle);',
    '  float sa = sin(uAngle);',
    '  vec3 P = N * ca - cross(k, N) * sa + k * dot(k, N) * (1.0 - ca);',
    /* Luz principal arriba-izquierda, rebote suave y brillo especular. */
    '  vec3 L = normalize(vec3(-0.45, 0.60, 0.72));',
    '  float diff = max(dot(N, L), 0.0);',
    '  float rim = pow(1.0 - max(N.z, 0.0), 2.2);',
    '  vec3 base = vec3(0.972, 0.976, 0.971);',
    '  vec3 col = base * (0.72 + 0.33 * diff);',
    '  col += vec3(0.030, 0.050, 0.035) * max(dot(N, normalize(vec3(0.55, -0.55, 0.45))), 0.0);',
    '  col -= vec3(0.10, 0.105, 0.102) * rim;',
    '  vec3 Hv = normalize(L + vec3(0.0, 0.0, 1.0));',
    '  float ndh = max(dot(N, Hv), 0.0);',
    '  float spec = pow(ndh, 46.0);',
    '  float sheen = pow(ndh, 7.0);',
    '  col += vec3(1.0, 1.0, 0.985) * (spec * 0.62 + sheen * 0.05);',
    /* Logo impreso en la esfera: cara frontal y cara trasera (legible al girar). */
    '  if (uHasTex > 0.5 && abs(P.z) > 0.001) {',
    '    float px = P.z > 0.0 ? P.x : -P.x;',
    '    float span = 0.78;',
    '    vec2 uv = vec2(0.5 + px * 0.5 / span, 0.5 - P.y * 0.5 / span);',
    '    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {',
    '      vec4 tex = texture2D(uTex, uv);',
    '      vec3 logoCol = tex.rgb * (0.74 + 0.30 * diff);',
    '      col = mix(col, logoCol, tex.a * 0.97);',
    '    }',
    '  }',
    '  gl_FragColor = vec4(col, alpha);',
    '}'
  ].join('\n');

  function boot() {
    var host = document.body || document.documentElement;
    if (!host) { setTimeout(boot, 30); return; }
    if (document.getElementById('ilatek-calendar-preload')) return;

    var style = document.createElement('style');
    style.id = 'ilatek-calendar-preload-style';
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);

    var overlay = document.createElement('div');
    overlay.id = 'ilatek-calendar-preload';
    overlay.setAttribute('aria-hidden', 'true');

    var card = document.createElement('div');
    card.className = 'ilp-card';

    var world = document.createElement('div');
    world.className = 'ilp-world';
    var stage = document.createElement('div');
    stage.className = 'ilp-stage';
    var shadow = document.createElement('div');
    shadow.className = 'ilp-shadow';
    shadow.setAttribute('aria-hidden', 'true');
    world.appendChild(stage);
    world.appendChild(shadow);
    card.appendChild(world);

    overlay.appendChild(card);
    host.appendChild(overlay);

    var done = false;
    var roundDone = false;
    var widgetReady = false;
    var minDone = false;
    var observer = null;
    var watchdog = null;
    var minTimer = null;
    var roundTimer = null;
    var raf = null;
    var gl = null;
    var angleLoc = null;
    var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    /* El pad arranca junto con la animación de la esfera (también en móvil). */
    var padSignaled = false;
    var padTries = 0;
    function startPadWithAnim() {
      if (padSignaled) return;
      try {
        if (window.IlatekCalSound && window.IlatekCalSound.startPadFromPreload) {
          padSignaled = true;
          window.IlatekCalSound.startPadFromPreload();
        } else if (padTries++ < 20) {
          setTimeout(startPadWithAnim, 120);
        }
      } catch (err) { padSignaled = true; }
    }
    startPadWithAnim();

    /* ---------- Esfera 3D con WebGL + logo SVG como textura ---------- */

    var logoImg = new Image();
    var canvas = null;

    function makeFallback() {
      if (!stage) return;
      var fb = document.createElement('div');
      fb.className = 'ilp-fallback';
      var img = document.createElement('img');
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.src = LOGO_URI;
      fb.appendChild(img);
      stage.appendChild(fb);
    }

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        try { gl.deleteShader(sh); } catch (err) {}
        return null;
      }
      return sh;
    }

    function initGL() {
      try {
        canvas = document.createElement('canvas');
        canvas.className = 'ilp-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        var opts = { alpha: true, antialias: true, premultipliedAlpha: false };
        gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
        if (!gl) return false;
        var vs = compile(gl.VERTEX_SHADER, VERT);
        var fs = compile(gl.FRAGMENT_SHADER, FRAG);
        if (!vs || !fs) { gl = null; return false; }
        var prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
        gl.useProgram(prog);

        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var aPos = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        gl.uniform1i(gl.getUniformLocation(prog, 'uTex'), 0);
        gl.activeTexture(gl.TEXTURE0);
        var tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.uniform1f(gl.getUniformLocation(prog, 'uHasTex'), 0);
        angleLoc = gl.getUniformLocation(prog, 'uAngle');
        gl.uniform1f(angleLoc, 0);

        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0, 0, 0, 0);

        var hasLoc = gl.getUniformLocation(prog, 'uHasTex');
        var progRef = prog;

        logoImg.onload = function () {
          try {
            var tc = document.createElement('canvas');
            tc.width = 512;
            tc.height = 512;
            var tx = tc.getContext('2d');
            tx.clearRect(0, 0, 512, 512);
            tx.drawImage(logoImg, 0, 0, 512, 512);
            gl.useProgram(progRef);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
            gl.uniform1f(hasLoc, 1);
            if (reduced) drawSphere(0);
          } catch (err) {}
        };
        logoImg.onerror = function () {};
        logoImg.src = LOGO_URI;
        return true;
      } catch (err) {
        gl = null;
        return false;
      }
    }

    function resizeCanvas() {
      if (!gl || !canvas || !stage) return;
      var rect = stage.getBoundingClientRect();
      var cssW = rect.width || 120;
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var size = Math.max(64, Math.round(cssW * dpr));
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
    }

    function drawSphere(angle) {
      if (!gl || !canvas) return;
      resizeCanvas();
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(angleLoc, angle);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function nowMs() {
      return (window.performance && performance.now) ? performance.now() : Date.now();
    }

    /* Esfera 3D dibujada por código (WebGL con respaldo CSS). */
    function startCoded() {
      if (initGL()) {
        stage.appendChild(canvas);
      } else {
        gl = null;
        canvas = null;
        makeFallback();
      }
      var startAt = nowMs();
      function frame() {
        raf = null;
        if (done) return;
        if (gl && canvas) {
          var t = nowMs() - startAt;
          var angle = (t / SPIN_MS) * Math.PI * 2;
          drawSphere(angle);
        }
        if (!reduced && !done && gl && canvas) raf = requestAnimationFrame(frame);
      }
      if (gl && canvas) {
        drawSphere(0);
        if (!reduced && window.requestAnimationFrame) raf = requestAnimationFrame(frame);
      }
    }

    /* WebP animado dentro de la tarjeta; si la imagen falla, cae a la esfera 3D. */
    if (WEBP) {
      card.classList.add('ilp-webp');
      if (reduced) {
        var still = document.createElement('div');
        still.className = 'ilp-webp-still';
        still.setAttribute('aria-hidden', 'true');
        still.style.backgroundImage = 'url("' + WEBP.replace(/["\\]/g, '\\$&') + '")';
        card.insertBefore(still, card.firstChild);
      } else {
        var webpImg = document.createElement('img');
        webpImg.className = 'ilp-webp-img';
        webpImg.alt = '';
        webpImg.setAttribute('aria-hidden', 'true');
        webpImg.decoding = 'async';
        var webpFailed = false;
        webpImg.onerror = function () {
          if (webpFailed) return;
          webpFailed = true;
          card.classList.remove('ilp-webp');
          if (webpImg.parentNode) webpImg.parentNode.removeChild(webpImg);
          startCoded();
        };
        webpImg.src = WEBP;
        card.insertBefore(webpImg, card.firstChild);
      }
    } else {
      startCoded();
    }

    /* ---------- Ciclo de vida de la precarga ---------- */

    function cleanup() {
      if (raf) { try { cancelAnimationFrame(raf); } catch (err) {} raf = null; }
      try { if (gl) { var lc = gl.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); } } catch (err) {}
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (style.parentNode) style.parentNode.removeChild(style);
      if (observer) { try { observer.disconnect(); } catch (err) {} }
      if (watchdog) { clearTimeout(watchdog); watchdog = null; }
      if (minTimer) { clearTimeout(minTimer); minTimer = null; }
      if (roundTimer) { clearTimeout(roundTimer); roundTimer = null; }
    }

    function hide() {
      if (done) return;
      done = true;
      overlay.classList.add('ilp-hide');
      setTimeout(cleanup, 700);
    }

    function maybeHide() {
      if (roundDone && widgetReady && minDone) hide();
    }

    function ready() {
      return !!document.querySelector(SEL + ' .vdpCell');
    }

    function markReady() {
      if (widgetReady) return;
      widgetReady = true;
      maybeHide();
    }

    function markRoundDone() {
      roundDone = true;
      maybeHide();
    }

    /* La precarga nunca se va antes de 4 s (ni antes del giro completo de la esfera). */
    minTimer = setTimeout(function () { minDone = true; maybeHide(); }, MIN_SHOW);
    roundTimer = setTimeout(markRoundDone, ROUND_MS);

    if (ready()) markReady();

    if (window.MutationObserver) {
      observer = new MutationObserver(function () {
        if (ready()) markReady();
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    overlay.addEventListener('click', hide);
    overlay.addEventListener('touchstart', hide, { passive: true });
    watchdog = setTimeout(hide, MAX_WAIT);
  }

  boot();
})();
