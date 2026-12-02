// Ilatek · metadatos de las 55 gemelas inglesas.
//
// La copia histórica solo aporta el título ya traducido; la descripción se
// normaliza al contrato actual ($50/$250) y las páginas sin precio usan copy
// institucional. El generador siempre parte del HTML español actual.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './site-paths.mjs';
import { LANG_PAGES, enFileFor } from './lang-map.mjs';

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const stripCounty = (s) => clean(s).replace(/\s+in\s+\{\{custom_values\.business__county_name\}\}.*$/i, '').replace(/\s*\|\s*Ilatek.*$/i, '');

const MANUAL = {
  home: {
    title: 'Property Cleaning and Roof Maintenance in {{custom_values.business__county_name}} | Ilatek',
    description: 'Residential, commercial and industrial cleaning + roof maintenance in {{custom_values.business__county_name}}. Clear per-service pricing, an online quote and coverage across all 78 municipalities.',
  },
  'reparacion-de-techos': {
    title: 'Roof Repair in {{custom_values.business__county_name}} | Ilatek Techos',
    description: 'Roof repair in {{custom_values.business__county_name}} from $250: leaks, seepage and cracks on concrete, zinc and asphalt roofs. Book with a $50 deposit deducted from the total, written warranty and 78 municipalities.',
  },
  'limpieza-residencial': {
    title: 'Residential Cleaning in {{custom_values.business__county_name}} | Ilatek',
    description: 'Residential cleaning in {{custom_values.business__county_name}}: regular and deep cleaning from $250 for houses and apartments across the 78 municipalities. Instant quote and a $50 deposit deducted from the total.',
  },
  conocenos: {
    title: 'About Ilatek in {{custom_values.business__county_name}} | Ilatek Property Solution',
    description: 'Meet the team behind Ilatek Property Solution: roof repair and sealing plus residential, commercial and industrial cleaning across Puerto Rico.',
  },
  politica: {
    title: 'Privacy Policy | Ilatek',
    description: 'How Ilatek collects, uses and protects the information you share when requesting a quote or scheduling a service in Puerto Rico.',
  },
  terminos: {
    title: 'Terms and Conditions | Ilatek',
    description: 'Terms and conditions for Ilatek quotes, scheduling, service scope and payments for roof and cleaning work in Puerto Rico.',
  },
  garantia: {
    title: 'Service Warranty | Ilatek',
    description: 'Ilatek written service warranty: what it covers, its conditions and how to request support for roof or cleaning work.',
  },
  resenas: {
    title: 'Customer Reviews | Ilatek',
    description: 'Verified Ilatek customer reviews for roof repair, roof sealing and residential, commercial and industrial cleaning in Puerto Rico.',
  },
  comunidades: {
    title: 'Communities We Serve in Puerto Rico | Ilatek',
    description: 'Ilatek serves all 78 municipalities of Puerto Rico. Find your town and request roof repair, sealing or cleaning service.',
  },
  'pintura-residencial': {
    title: 'Residential Painting in {{custom_values.business__county_name}} | Ilatek',
    description: 'Residential painting in {{custom_values.business__county_name}} from $250: interior and exterior preparation, patching and a clean finish. Instant quote and a $50 deposit deducted from the total.',
  },
};

const TITLE_OVERRIDE = {
  techos: 'Roofing in {{custom_values.business__county_name}} | Ilatek Techos',
  'servicios-techos': 'Roofing Services in {{custom_values.business__county_name}} | Ilatek Techos',
  'inspeccion-de-techos': 'Roof Inspection in {{custom_values.business__county_name}} | Ilatek Techos',
  'inspeccion-y-mantenimiento-de-techos': 'Roof Inspection and Maintenance in {{custom_values.business__county_name}} | Ilatek Techos',
};

const INSTITUTIONAL = new Set(['home', 'reparacion-de-techos', 'limpieza-residencial', 'conocenos', 'politica', 'terminos', 'garantia', 'resenas', 'comunidades', 'pintura-residencial']);

function historicalHead(page) {
  const dirs = [
    `.tmp-cambio/${page.folder}`,
    `.tmp-cambio/${page.folder.replace('categorias/limpieza', 'categorias/servicios')}`,
    `.tmp-cambio/${page.esSlug}`,
  ];
  for (const dir of dirs) {
    const file = path.join(ROOT, dir, 'en/HEAD-TEMPLATE.html');
    if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  }
  return '';
}

function currentImage(page) {
  const html = read(page.source);
  const m = /<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i.exec(html);
  return m ? m[1] : `https://cdn.jsdelivr.net/gh/aocpdev/Ilatek@main/assets/social/${page.esSlug}-1200.webp`;
}

const out = {};
for (const page of LANG_PAGES) {
  const manual = MANUAL[page.esSlug];
  const head = historicalHead(page);
  const histTitle = head && /<title>([^<]*)<\/title>/i.exec(head);
  const histDesc = head && /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i.exec(head);
  let title = TITLE_OVERRIDE[page.esSlug] || (manual && manual.title) || (histTitle && histTitle[1]) || '';
  title = clean(title)
    .replace(/^Free\s+/i, '')
    .replace(/\s*in\{\{/g, ' in {{')
    .replace(/\s*\|\s*Free\s+/i, ' | ');
  if (!title) title = `${page.enSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} in {{custom_values.business__county_name}} | Ilatek`;

  let description = manual && manual.description ? manual.description : '';
  if (!description && INSTITUTIONAL.has(page.esSlug)) {
    description = `${stripCounty(title)} in {{custom_values.business__county_name}}. Request your quote with a $50 deposit deducted from the total.`;
  }
  if (!description) {
    description = `${stripCounty(title)} in {{custom_values.business__county_name}} from $250. Instant quote, clear written pricing and a $50 deposit deducted from the total. Coverage across all 78 municipalities.`;
  }
  // La copia histórica de descripción solo se usa si ya está limpia de precios
  // viejos y de "free"; nunca se publica una tarifa fuera de $50/$250.
  if (!description && histDesc) {
    const old = clean(histDesc[1]);
    if (!/\$\s?\d/.test(old) && !/\bfree\b/i.test(old)) description = old;
  }
  description = clean(description);

  const titleForAlt = clean(title).replace(/\s*\|\s*Ilatek(?:\s+Techos|\s+Property Solution)?\s*$/i, '');
  out[page.esSlug] = {
    key: page.esSlug,
    esFile: page.source,
    enFile: enFileFor(page),
    enPath: page.en,
    esPath: page.es,
    lote: ['home', 'reparacion-de-techos', 'limpieza-residencial'].includes(page.esSlug)
      ? ({ home: '001-inicio', 'reparacion-de-techos': '033-reparacion-de-techos', 'limpieza-residencial': '023-limpieza-residencial' })[page.esSlug]
      : `en-${page.enSlug}`,
    name: `${titleForAlt} EN`,
    title,
    description,
    image: page.esSlug === 'home'
      ? 'https://cdn.jsdelivr.net/gh/aocpdev/Ilatek@main/assets/social/home-1200.webp'
      : currentImage(page),
    imageAlt: `${titleForAlt} — Ilatek`,
  };
}

fs.writeFileSync(path.join(ROOT, 'src/i18n/en-pages.json'), JSON.stringify(out, null, 2) + '\n');
console.log('páginas:', Object.keys(out).length);
for (const [slug, p] of Object.entries(out)) console.log(slug, '|', p.title, '|', p.description.slice(0, 70));
