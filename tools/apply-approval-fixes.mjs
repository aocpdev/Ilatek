// Ilatek · criterios de aprobación del propietario, aplicación mecánica.
//
// Uso:
//   node tools/apply-approval-fixes.mjs            aplica sobre las fuentes del lote
//   node tools/apply-approval-fixes.mjs --check    audita sin escribir (sale 1 si falta algo)
//
// Qué hace, solo donde falta y con marcadores idempotentes:
//   1. Inserta el bloque de clima canónico (componentes/ghl-clima-embed.html)
//      en las landings de servicio, antes de la fila de reseñas.
//   2. Añade el CSS de aprobación: en móvil la foto del hero va debajo del H1
//      (mismo orden que /pintura-residencial) y en escritorio cada sección usa
//      100vh, como el Home.
//   3. Retira el residuo de la sección Conócenos de /servicios: esa sección ya
//      vive en su página dedicada /conocenos.
//
// Después de aplicar: node tools/sync-artifacts.mjs && npm test
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { faqItems, checkHtml } from '../src/faq/faq-core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'GHL-PUBLICAR/lote-sitio/por-pagina');
const COMPONENT = path.join(ROOT, 'componentes/ghl-clima-embed.html');
const CHECK = process.argv.includes('--check');
const RESET = process.argv.includes('--reset');

const clima = fs.readFileSync(COMPONENT, 'utf8').trimEnd();

// Landings donde el clima no aplica: Home y Comunidades ya lo traen, Conócenos
// es la página de marca y las legales/reseñas no venden un servicio con clima.
const CLIMA_SKIP = new Set([
  '001-inicio',
  '005-comunidades',
  '006-conocenos',
  '010-garantia',
  '027-politica',
  '035-resenas',
  '053-terminos',
]);

const TECHOS = new Set([
  'canaletas-y-bajantes', 'empozamiento-de-techos', 'impermeabilizacion-de-techos',
  'inspeccion-de-techos', 'inspeccion-y-mantenimiento-de-techos',
  'instalacion-y-reemplazo-de-techos', 'lavado-a-presion-techos',
  'limpieza-de-techos-y-canaletas', 'mantenimiento-de-techos', 'membrana-asfaltica',
  'recubrimiento-elastomerico', 'reparacion-de-filtraciones', 'reparacion-de-goteras',
  'reparacion-de-grietas-techos', 'reparacion-de-techos', 'reparacion-post-huracan',
  'sellado-acrilico', 'sellado-de-poliuretano', 'sellado-de-silicona',
  'sellado-de-techos', 'sellado-de-techos-comercial', 'sellado-de-techos-industrial',
  'sellado-de-techos-residencial', 'servicios-techos', 'techos', 'techos-de-asfalto',
  'techos-de-concreto', 'techos-de-madera', 'techos-de-teja', 'techos-de-zinc',
  'techos-planos', 'techos-por-segmento', 'tragaluces', 'ventanas',
]);

const START = '/* ILATEK:APPROVAL:START';
const END = '/* ILATEK:APPROVAL:END */';

const rows = [];
const problems = [];

function sourceOf(folder) {
  const info = fs.readFileSync(path.join(DIR, folder, '1-PAGINA.txt'), 'utf8');
  const m = /Origen en el repo:\s*(\S+)/.exec(info);
  return m ? path.join(ROOT, m[1].replace(/\\/g, '/')) : null;
}

function slugOf(folder) {
  const info = fs.readFileSync(path.join(DIR, folder, '1-PAGINA.txt'), 'utf8');
  const m = /^Slug:\s*(.*)$/m.exec(info);
  return m ? m[1].trim() : '';
}

function climaBlock(slug) {
  if (slug === 'pintura-residencial') {
    return clima
      .replace('data-clima-service="Limpieza y Techos"', 'data-clima-service="Pintura Residencial"')
      .replace('data-clima-pick="mantenimiento de techos y limpieza en exteriores"', 'data-clima-pick="pintura residencial"')
      .replace('data-clima-dest="/cotizacion"', 'data-clima-dest="/cotizacion-pintura"');
  }
  const family = TECHOS.has(slug) ? 'techos' : 'limpieza';
  const service = family === 'techos' ? 'Reparación y Sellado de Techos' : 'Limpieza y Techos';
  const pick = family === 'techos' ? 'reparación y sellado de techos' : 'mantenimiento de techos y limpieza en exteriores';
  const dest = family === 'techos' ? '/cotizacion-techos' : '/cotizacion';
  return clima
    .replace('data-clima-family="limpieza"', `data-clima-family="${family}"`)
    .replace('data-clima-service="Limpieza y Techos"', `data-clima-service="${service}"`)
    .replace('data-clima-pick="mantenimiento de techos y limpieza en exteriores"', `data-clima-pick="${pick}"`)
    .replace('data-clima-dest="/cotizacion"', `data-clima-dest="${dest}"`);
}

function sectionSelector(html) {
  const main = html.indexOf('<main');
  if (main >= 0) return 'main>section';
  const ids = [...html.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((id) => id !== 'ilatek-nav');
  return ids.map((id) => '#' + id).join(',');
}

function approvalCss(html) {
  const hero = /class="[^"]*hero-card/.test(html);
  const selector = sectionSelector(html);
  let css = `${START} · hero móvil como /pintura-residencial + secciones 100vh en escritorio */\n`;
  if (hero) {
    css += `@media(max-width:900px){
  main [class*="-hero-grid"]{grid-template-columns:1fr!important}
  main [class*="-hero-copy"]{display:contents}
  main [class*="-hero-copy"]>*{order:4}
  main [class*="-hero-copy"]>[class*="-eyebrow"]{order:1}
  main [class*="-hero-copy"]>h1{order:2}
  main [class*="-hero-card"]{order:3;margin-top:22px!important}
  main [class*="-hero-copy"]>[class*="-hero-sub"]{order:4}
  main [class*="-hero-copy"]>[class*="-hero-actions"]{order:5}
  main [class*="-hero-copy"]>[class*="-hero-facts"]{order:6}
}
`;
  }
  if (selector) {
    css += `@media(min-width:1025px){
${selector}{min-height:100vh;min-height:100svh;display:flex;flex-direction:column;justify-content:center}
}
`;
  }
  css += END;
  return css;
}

function insertCss(html, css) {
  // Dentro del contenido, no antes: composeShell inserta el header en el primer
  // <main>/<section>, así que un bloque previo se reordenaría en cada pasada.
  const block = `<style>\n${css}\n</style>\n`;
  const main = /<main\b[^>]*>/.exec(html);
  if (main) {
    const at = main.index + main[0].length;
    return html.slice(0, at) + '\n' + block + html.slice(at);
  }
  const sections = [...html.matchAll(/<section\b[^>]*>/g)];
  const firstContent = sections.find((m) => !/id=["']ilatek-nav["']/.test(m[0]));
  if (!firstContent) return html + '\n' + block;
  const at = firstContent.index + firstContent[0].length;
  return html.slice(0, at) + '\n' + block + html.slice(at);
}

// Las legales usan <details> también para cláusulas. El modelo del proyecto
// considera FAQ todo bloque desplegable con H3 y respuesta: el FAQPage debe
// espejar exactamente esos bloques, no solo las cinco preguntas del final.
function syncFaqPage(html) {
  const errs = checkHtml(html);
  if (!errs.some((e) => e.startsWith('H3 sin schema'))) return html;
  const items = faqItems(html).filter((x) => x.q);
  if (!items.length) return html;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'es',
    mainEntity: items.map((x) => ({
      '@type': 'Question',
      name: x.q,
      acceptedAnswer: { '@type': 'Answer', text: x.a },
    })),
  };
  return html.replace(
    /(<script[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi,
    (whole, open, body, close) =>
      /"FAQPage"/.test(body) ? `${open}${JSON.stringify(schema, null, 1)}${close}` : whole,
  );
}

function removeConocenos(html) {
  const pos = html.indexOf('id="ilatek-conocenos"');
  if (pos < 0) return html;
  const start = html.lastIndexOf('<!--', pos);
  const end = html.indexOf('</section>', pos) + '</section>'.length;
  if (start < 0 || end < pos) return html;
  return html.slice(0, start) + html.slice(end);
}

for (const folder of fs.readdirSync(DIR).sort()) {
  const file = path.join(DIR, folder, '1-PAGINA.txt');
  if (!fs.existsSync(file)) continue;
  const source = sourceOf(folder);
  if (!source || !fs.existsSync(source)) {
    problems.push(`${folder}: fuente ausente`);
    continue;
  }
  const slug = slugOf(folder);
  let html = fs.readFileSync(source, 'utf8');
  const before = html;
  const actions = [];

  if (RESET && html.includes(START)) {
    html = html.replace(/<style>\s*\/\* ILATEK:APPROVAL:START[\s\S]*?ILATEK:APPROVAL:END \*\/\s*<\/style>\n?/, '');
    actions.push('css retirado');
  }
  // Un --reset antiguo dejó el envoltorio vacío; se retira para que el shell
  // vuelva a ser idempotente antes de insertar el bloque nuevo.
  html = html.replace(/<style>\s*<\/style>\n?/g, '');

  if (folder === '043-servicios' && /id="ilatek-conocenos"/.test(html)) {
    html = removeConocenos(html);
    actions.push('conócenos retirado');
  }

  // Una pregunta FAQ nunca escribe la localidad a mano: usa el Custom Value.
  if (/<details\b[\s\S]*?<h3[^>]*>[\s\S]*?\b(en Puerto Rico)\b[\s\S]*?<\/h3>/.test(html)) {
    html = html.replace(
      /(<details\b[^>]*>[\s\S]*?<h3[^>]*>)([\s\S]*?)(<\/h3>)/g,
      (m, open, q, close) => open + q.replace(/\ben Puerto Rico\b/g, 'en {{custom_values.county_name_and_state}}') + close,
    );
    actions.push('FAQ sin literal PR');
  }

  if (checkHtml(html).some((e) => e.startsWith('H3 sin schema'))) {
    html = syncFaqPage(html);
    actions.push('FAQPage paridad');
  }

  if (!CLIMA_SKIP.has(folder) && !/id="ilatek-clima"/.test(html)) {
    const at = html.indexOf('<section id="ilatek-reviews"');
    if (at < 0) {
      problems.push(`${folder}: sin punto de inserción para clima`);
    } else {
      html = html.slice(0, at) + climaBlock(slug) + '\n\n    ' + html.slice(at);
      actions.push('clima');
    }
  }

  // El bloque canónico lista todos los servicios; en techos esos nombres de
  // limpieza son copy ajeno a la página. Se filtran del selector sin tocar el
  // resto del bloque ni el HTML del home.
  if (TECHOS.has(slug) && /id="ilatek-clima"/.test(html)) {
    const beforeClima = html;
    html = html.replace(
      /(<!-- ILATEK:CLIMA:START -->)([\s\S]*?)(<!-- ILATEK:CLIMA:END -->)/,
      (m, open, body, close) => open + body.replace(/\["limpieza","[^"]+"\],?/g, '') + close,
    );
    if (html !== beforeClima) actions.push('clima sin limpieza');
  }

  // El Home es la referencia de estas reglas y conserva su composición propia.
  if (folder !== '001-inicio' && !html.includes(START)) {
    html = insertCss(html, approvalCss(html));
    actions.push('css aprobación');
  }

  if (html !== before && !CHECK) fs.writeFileSync(source, html);
  if (CHECK && html !== before) problems.push(`${folder}: pendiente (${actions.join(', ')})`);
  rows.push({ folder, actions });
}

console.log(JSON.stringify({
  modo: CHECK ? 'auditoría' : 'aplicación',
  paginas: rows.length,
  conCambios: rows.filter((r) => r.actions.length).length,
  detalle: rows.filter((r) => r.actions.length).map((r) => `${r.folder}: ${r.actions.join(', ')}`),
  problemas: problems.length,
}, null, 2));
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
