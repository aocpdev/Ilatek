// Ilatek · hreflang recíproco para los 55 pares ES/EN.
//
// El HEAD de cada página declara canonical propio y los tres alternates del par
// (es-PR, en-US, x-default). Es idempotente: retira los alternates anteriores y
// vuelve a insertar el bloque canónico. No toca <title>, description ni OG.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './site-paths.mjs';
import { LANG_PAGES, enFileFor } from './lang-map.mjs';

const BASE = 'https://{{custom_values.website_url}}';
const out = [];

function findHead(startFile) {
  let dir = path.dirname(path.join(ROOT, startFile));
  for (let i = 0; i < 5; i++) {
    const file = path.join(dir, 'HEAD-TEMPLATE.html');
    if (fs.existsSync(file)) return file;
    const seo = path.join(dir, 'seo.json');
    if (fs.existsSync(seo)) {
      // Algunos paquetes solo tienen seo.json; se crea el HEAD desde sus campos.
      const data = JSON.parse(fs.readFileSync(seo, 'utf8'));
      const lines = [
        '<!-- Referencia del HEAD. Generado desde seo.json; no duplicar en GHL. -->',
        data.metaTagTitle && `<title>${data.metaTagTitle}</title>`,
        data.metaTagDescription && `<meta name="description" content="${String(data.metaTagDescription).replace(/"/g, '&quot;')}">`,
        data.canonical && `<link rel="canonical" href="${data.canonical}">`,
        data.metaTagImage && `<meta property="og:image" content="${data.metaTagImage}">`,
      ].filter(Boolean).join('\n') + '\n';
      fs.writeFileSync(file, lines);
      return file;
    }
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return null;
}

function apply(file, own, alt, lang) {
  let html = fs.readFileSync(file, 'utf8');
  const ownUrl = BASE + (own === '/' ? '/' : own);
  const altUrl = BASE + (alt === '/' ? '/' : alt);
  html = html.replace(/[ \t]*<link\s+rel=["']alternate["'][^>]*hreflang=["'][^"']+["'][^>]*>\s*\r?\n?/gi, '');
  let canon = new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["'][^"']+["'][^>]*>`, 'i');
  if (!canon.test(html)) {
    const line = `<link rel="canonical" href="${ownUrl}">`;
    const titleRe = /<title\b[^>]*>[\s\S]*?<\/title>/i;
    html = titleRe.test(html)
      ? html.replace(titleRe, (m) => `${m}\n${line}`)
      : line + '\n' + html;
  }
  html = html.replace(canon, (m) => m.replace(/href=["'][^"']+["']/, `href="${ownUrl}"`));
  const block = [
    `<link rel="alternate" hreflang="es-PR" href="${own === '/' || lang === 'es' ? ownUrl : altUrl}">`,
    `<link rel="alternate" hreflang="en-US" href="${lang === 'en' ? ownUrl : altUrl}">`,
    `<link rel="alternate" hreflang="x-default" href="${own === '/' || lang === 'es' ? ownUrl : altUrl}">`,
  ].join('\n');
  html = html.replace(new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["'][^"']+["'][^>]*>`, 'i'), (m) => `${m}\n${block}`);
  fs.writeFileSync(file, html);
  out.push({ file: path.relative(ROOT, file).replace(/\\/g, '/'), lang, own, alt });
}

// Esta carpeta comparte HEAD con /techos; su par necesita un HEAD propio.
const HEAD_OVERRIDES = {
  'servicios-techos': {
    es: 'categorias/techos/es/servicios-techos.HEAD-TEMPLATE.html',
    en: 'categorias/techos/en/roofing-services.HEAD-TEMPLATE.html',
  },
};
for (const page of LANG_PAGES) {
  const override = HEAD_OVERRIDES[page.esSlug];
  const esHead = override ? path.join(ROOT, override.es) : findHead(page.source);
  const enHead = override ? path.join(ROOT, override.en) : findHead(enFileFor(page));
  if (!esHead || !enHead) {
    out.push({ missing: page.esSlug, esHead: !!esHead, enHead: !!enHead });
    continue;
  }
  apply(esHead, page.es, page.en, 'es');
  apply(enHead, page.en, page.es, 'en');
}
console.log(JSON.stringify({ heads: out.filter((x) => x.file).length, missing: out.filter((x) => x.missing) }, null, 2));
