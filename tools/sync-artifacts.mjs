// Ilatek · paridad de artefactos de publicación.
//
// Cada carpeta de GHL-PUBLICAR/lote-sitio/por-pagina contiene el código que se
// pega en GHL. Este script garantiza que ese archivo sea el reflejo fiel de su
// página fuente actual: mismo cuerpo, mismo menú canónico y mismo pie canónico.
//
// Uso:
//   node tools/sync-artifacts.mjs          regenera los artefactos desde su origen
//   node tools/sync-artifacts.mjs --check  audita sin escribir (sale 1 si hay drift)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { shellPath } from './page-shell.mjs';
import { LANG_PAGES, enFileFor } from './lang-map.mjs';

const ROOT = process.cwd();
const ROOTS = [ROOT + '/GHL-PUBLICAR/lote-sitio/por-pagina', ROOT + '/GHL-PUBLICAR/lote-en/por-pagina'];
const CHECK = process.argv.includes('--check');
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex').slice(0, 8);

const navUnit = (html) => {
  const start = html.search(/<section\b[^>]*\bid=["']ilatek-nav["']/i);
  if (start < 0) return '';
  const end = html.indexOf('</section>', start) + 10;
  const m = /^\s*<script\b[^>]*>[\s\S]*?<\/script>/.exec(html.slice(end));
  return html.slice(start, end + (m ? m[0].length : 0));
};
const footerUnit = (html) => {
  const start = html.indexOf('<footer id="ilatek-footer"');
  if (start < 0) return '';
  return html.slice(start, html.indexOf('</footer>', start) + 9);
};

// El sitio publica tres shells y cada uno tiene su unidad canónica de menú y pie:
//  · es   — menú y pie del website en español.
//  · en   — el mismo menú (el idioma se resuelve por URL) y el pie traducido.
//  · home — menú nuevo aprobado tal como está publicado: sin blog y sin toggle
//           ES/EN, con el pie del home (ajuste móvil de dos columnas).
// Una página solo cumple si su unidad es idéntica a la de su shell: no hay
// exenciones y cualquier cambio dentro de un shell sigue rompiendo la auditoría.
const readUnit = (file, extract) => extract(fs.readFileSync(ROOT + file, 'utf8'));
// El menú EN es el mismo componente traducido: solo cambian los dos enlaces
// ES/EN del toggle, que apuntan a la pareja de cada página. Se normalizan para
// comparar la estructura traducida sin aceptar un menú distinto.
const normalizeLangHrefs = (nav) =>
  nav.replace(/<a\b[^>]*\bdata-ilatek-lang-link=["'][^"']+["'][^>]*>/gi, (tag) =>
    tag.replace(/\bhref=(["'])[^"']*\1/i, 'href="{{LANG_HREF}}"'));
const shells = {
  es: { nav: readUnit('/componentes/ghl-nav-embed.html', navUnit), footer: readUnit('/ghl-footer-embed.html', footerUnit) },
  en: {
    nav: normalizeLangHrefs(readUnit('/home/en/landing-pages/home.en.html', navUnit)),
    footer: readUnit('/home/en/landing-pages/home.en.html', footerUnit),
  },
};
const shellOf = (rel) => /(^|\/)en\/landing-pages\//.test(rel) || /\.en\.html$/.test(rel) ? 'en' : 'es';

const rows = [];
const bad = [];

for (const DIR of ROOTS) {
for (const name of fs.readdirSync(DIR).sort()) {
  const dir = path.join(DIR, name);
  if (!fs.statSync(dir).isDirectory()) continue;
  const artPath = path.join(dir, '2-CODIGO-CUSTOM-HTML.html');
  const infoPath = path.join(dir, '1-PAGINA.txt');
  if (!fs.existsSync(artPath) || !fs.existsSync(infoPath)) continue;

  const info = fs.readFileSync(infoPath, 'utf8');
  const m = /Origen en el repo:\s*(\S+)/.exec(info);
  const rel = m && m[1].replace(/\\/g, '/');
  const sourcePath = rel && path.join(ROOT, rel);
  if (!sourcePath || !fs.existsSync(sourcePath)) {
    bad.push(`${name}: origen ausente (${rel || 'sin campo'})`);
    continue;
  }

  const source = fs.readFileSync(sourcePath, 'utf8');
  const current = fs.readFileSync(artPath, 'utf8');
  const next = source; // reflejo exacto: cuerpo, menú, pie y runtime del origen
  const same = current === next;

  if (!CHECK && !same) fs.writeFileSync(artPath, next);

  const after = CHECK ? current : next;
  const problems = [];
  if (!same && CHECK) problems.push('contenido != origen');
  const shell = shellOf(rel);
  const canonNavH = md5(shells[shell].nav), canonFootH = md5(shells[shell].footer);
  if ((after.match(/id="ilatek-nav"/g) || []).length !== 1) problems.push('nav != 1');
  const navH = shell === 'en' ? md5(normalizeLangHrefs(navUnit(after))) : md5(navUnit(after));
  if (navH !== canonNavH) problems.push('nav != canónico ' + canonNavH + ' (' + shell + ')');
  if ((after.match(/id="ilatek-footer"/g) || []).length !== 1) problems.push('pie != 1');
  if (md5(footerUnit(after)) !== canonFootH) problems.push('pie ' + md5(footerUnit(after)) + ' != ' + canonFootH + ' (' + shell + ')');
  // El menú compartido lleva exactamente un grupo ES/EN con dos enlaces reales.
  const langGroups = (after.match(/id="iln-lang"/g) || []).length;
  const langLinks = (after.match(/data-ilatek-lang-link=/g) || []).length;
  if (langGroups !== 1 || langLinks !== 2) problems.push(`toggle ES/EN ${langGroups}/${langLinks}`);
  if (!/data-en-ready="all"/.test(after)) problems.push('toggle sin data-en-ready=all');
  // Pareja positiva: la ruta del artefacto debe tener gemela y HEAD hreflang.
  const route = shellPath(rel);
  const pair = LANG_PAGES.find((p) => p.es === route || p.en === route);
  if (pair) {
    const esFile = pair.source, enFile = enFileFor(pair);
    if (!fs.existsSync(path.join(ROOT, esFile))) problems.push(`falta ES ${esFile}`);
    if (!fs.existsSync(path.join(ROOT, enFile))) problems.push(`falta EN ${enFile}`);
    const headOf = (file) => {
      if (/categorias\/techos\/es\/landing-pages\/servicios-techos\.html$/.test(file)) return 'categorias/techos/es/servicios-techos.HEAD-TEMPLATE.html';
      if (/categorias\/techos\/en\/landing-pages\/roofing-services\.en\.html$/.test(file)) return 'categorias/techos/en/roofing-services.HEAD-TEMPLATE.html';
      let dir = path.dirname(path.join(ROOT, file));
      for (let i = 0; i < 6; i++) {
        const h = path.join(dir, 'HEAD-TEMPLATE.html');
        if (fs.existsSync(h)) return h;
        const up = path.dirname(dir);
        if (up === dir) break;
        dir = up;
      }
      return path.join(ROOT, file);
    };
    const own = 'https://{{custom_values.website_url}}' + (route === '/' ? '/' : route);
    const h = fs.readFileSync(headOf(rel), 'utf8');
    const canon = (/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i.exec(h) || [])[1] || '';
    const alternates = [...h.matchAll(/<link\b[^>]*rel=["']alternate["'][^>]*hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)["']/gi)];
    if (canon !== own) problems.push(`canonical ${canon || 'ausente'} != ${own}`);
    for (const lang of ['es-PR', 'en-US', 'x-default']) {
      if (!alternates.some((m) => m[1] === lang && m[2] === (lang === 'en-US' ? 'https://{{custom_values.website_url}}' + pair.en : 'https://{{custom_values.website_url}}' + pair.es))) {
        problems.push(`hreflang ${lang} ausente o incorrecto`);
      }
    }
    // En las gemelas EN, el toggle estático debe apuntar a la pareja real de
    // esta página; el runtime lo refresca, pero el HTML servido también debe ser
    // correcto para un crawler. Las páginas ES conservan el toggle canónico.
    if (shell === 'en') {
      const langAnchors = [...after.matchAll(/<a\b[^>]*\bdata-ilatek-lang-link=["']([^"']+)["'][^>]*>/gi)]
        .map((m) => ({ lang: m[1], href: (m[0].match(/\bhref=["']([^"']+)["']/i) || [])[1] || '' }));
      for (const [lang, expectedPath] of [['es', pair.es], ['en', pair.en]]) {
        const anchor = langAnchors.find((a) => a.lang === lang);
        const expected = 'https://{{custom_values.website_url}}' + expectedPath;
        if (!anchor || anchor.href !== expected) problems.push(`toggle ${lang} ${anchor ? anchor.href : 'sin href'} != ${expected}`);
      }
    }
  }
  if (/<a\b[^>]*href="[^"]*\/blog/.test(after)) problems.push('enlace al blog');
  if (!/ILATEK:INTERNAL-LINKS:START/.test(after)) problems.push('runtime sin contrato');
  if (/gtInject|translate_a\/element\.js/.test(after)) problems.push('google translate');

  // Restos que el plan prohíbe en cualquier artefacto.
  // Los patrones se escriben con clases/escapes para que esta auditoría sea la
  // única pieza del árbol que pueda enumerar los restos sin contenerlos.
  const forbidden = [
    [/inspecci[oó]n(?:es)?\s+gratis|inspecci[oó]n\s+es\s+gratis/i, 'inspección sin costo'],
    [/free\s+inspection|inspection\s+is\s+free/i, 'inspección sin costo en inglés'],
    [/pie\u00b2|por\s+pie\s+cuadrado|per\s+sq\.?\s?ft/i, 'precio por superficie'],
    [/Recibe\s+tu\s+precio/i, 'encabezado del formulario de clima'],
    [/<form class="ilcl[-]form"/, 'formulario de clima'],
    [/\bOportunida[d]es\b/, 'columna retirada del pie'],
    [/Men[u]\s+Principal|>Main\s+Men[u]</, 'título del menú del pie'],
    [/<div class="ilf[-]brand"/, 'bloque del logo del pie'],
    [/class="ilf[-]sv[c][ "]/, 'tarjetas de imagen del pie'],
  ];
  for (const [rx, label] of forbidden) {
    if (rx.test(after)) problems.push(label);
  }

  // Las landings de techos que publican el módulo AEO de precio deben mostrar la
  // lista de precios por servicio, nunca la tabla vieja por tamaño de techo.
  const hasPriceModule = /id="ilt-aeo-(precio|costo)"/.test(after);
  if (/techos/.test(rel) && hasPriceModule) {
    if (!/class="[^"]*ilt-aeo-table--price/.test(after)) problems.push('sin tabla de precio por servicio');
  }
  if (/<table[^>]*class="[^"]*ilt-aeo-table--cost/.test(after)) problems.push('tabla por tamaño de techo');

  const bytes = Buffer.byteLength(after, 'utf8');
  const sha = crypto.createHash('sha256').update(after).digest('hex').slice(0, 12);
  const kb = Math.round(bytes / 1024);
  if (!CHECK) {
    const marker = /Archivo a pegar: 2-CODIGO-CUSTOM-HTML\.html \([^)]*\)/;
    const line = `Archivo a pegar: 2-CODIGO-CUSTOM-HTML.html (${kb} KB, sha256 ${sha})`;
    const txt = marker.test(info)
      ? info.replace(marker, line)
      : `${info.trimEnd()}\n${line}\n`;
    if (txt !== info) fs.writeFileSync(infoPath, txt);
  } else {
    const declared = /Archivo a pegar: 2-CODIGO-CUSTOM-HTML\.html \((\d+) KB, sha256 ([0-9a-f]+)\)/.exec(info);
    if (!declared) problems.push('1-PAGINA.txt sin tamaño/sha');
    else if (declared[1] !== String(kb) || declared[2] !== sha) problems.push('1-PAGINA.txt desactualizado');
  }

  rows.push({ name, rel, bytes });
  if (problems.length) bad.push(`${name}: ${problems.join(', ')}`);
}
}

console.log(JSON.stringify({
  modo: CHECK ? 'auditoría' : 'regeneración',
  artefactos: rows.length,
  tamanoMedioKB: Math.round(rows.reduce((a, r) => a + r.bytes, 0) / Math.max(rows.length, 1) / 1024),
  problemas: bad.length,
}, null, 2));
if (bad.length) {
  console.error('  ' + bad.join('\n  '));
  process.exit(1);
}
