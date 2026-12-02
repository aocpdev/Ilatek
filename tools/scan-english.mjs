// Ilatek · auditoría de copy inglés residual.
import fs from 'node:fs';
import { LANG_PAGES } from './lang-map.mjs';

const allow = /^(Puerto Rico|Añasco|Juncos|San Juan|Bayamón|Mayagüez|Ponce|Caguas|Carolina|Ilatek|Ilatek Techos|Español|ES|EN)$/i;
const words = /\b(que|de|del|la|el|los|las|para|con|sin|desde|hasta|tu|tus|su|sus|servicio|servicios|techos|techo|limpieza|más|años|garantía|depósito|agendar|cotización|municipios|casa|casas|agua|tiempo|nuestro|nuestra|incluye|precio|precios|reserva|reservar|ventana|ventanas|hogar|cliente|clientes|trabajo|equipo|seguro|escrita|escrito|descontable|profesional|profundidad|estándar|mudanza|organización|electrodomésticos|alfombras|aire|libre|paso|inspección|agenda|visita|diagnóstico|solicita|recibe|conócenos|pintura|residencial|comercial|industrial|mantenimiento|reparación|goteras|filtraciones|grietas|sellado|impermeabilización|canaletas|bajantes|tragaluces|techado|azotea|superficie|área|tamaño|caso|contrato|pago|factura|propiedad|edificio|local|oficina|empresa|negocio)\b|[\u00bf\u00a1]/i;
let total = 0;
for (const p of LANG_PAGES) {
  const file = `${p.folder}/en/landing-pages/${p.enSlug}.en.html`;
  if (!fs.existsSync(file)) { console.log('MISSING', p.esSlug, file); total++; continue; }
  const html = fs.readFileSync(file, 'utf8');
  const body = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<section\b[^>]*id="ilatek-nav"[\s\S]*?<\/section>/i, '')
    .replace(/<footer\b[^>]*id="ilatek-footer"[\s\S]*?<\/footer>/i, '')
    .replace(/<[^>]+>/g, '\n')
    .replace(/\{\{[^}]+\}\}/g, '');
  const lines = body.split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean)
    .filter((s) => !allow.test(s)).filter((s) => words.test(s));
  if (lines.length) {
    total++;
    console.log(`\n${p.esSlug} (${lines.length})\n  ${[...new Set(lines)].slice(0, 15).join('\n  ')}`);
  }
}
console.log(`\npáginas con residuo: ${total}/${LANG_PAGES.length}`);
