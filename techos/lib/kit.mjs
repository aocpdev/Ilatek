// Ilatek · Techos · kit de autoría de contenido por slug.
// Une la copy de secciones (en los clusters de data) con la capa META por slug
// —dueña de títulos de sección, precio y FAQ de cierre— para que cada landing
// reciba encabezados y descripciones propios de su servicio.
import { META } from './data/meta.mjs';

const WEBP = 'https://cdn.jsdelivr.net/gh/aocpdev/Ilatek@main/assets/optimized/';
const RAW = 'https://assets.cdn.filesafe.space/8OxUENFVM60EKzqsTcoD/media/';
// Copias WebP recomprimidas de las fotos de techos (ver techos/optimize-shots.mjs),
// servidas desde el mismo pipeline de assets/optimized que el resto del sitio.
const OPT = WEBP + 'techos/';
const REEMPLAZOS = OPT + 'reemplazos/';

// URL optimizada (WebP 1200 px) para una foto del CDN de GHL. El JPEG original
// sigue siendo el respaldo del <img>, así que un archivo que falte no rompe nada.
// Excepción: fotos cuya variante WebP aún no está en GitHub (la repo va adelante
// del remoto) se sirven por el transform de imágenes de GHL, siempre disponible
// aunque el CDN filesafe exija headers de navegador.
const LCTR = 'https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https://assets.cdn.filesafe.space/8OxUENFVM60EKzqsTcoD/media/';
const SERVE_LCTR = new Set(['6ac8583f195f9172ed03ad7b.jpg', '6ac8583d89da6e6f9bc73cb9.jpg', '6ac85838c478ac55355c46f2.jpg', '6ac85838195f9172ed03ac13.jpg', '6ac8583a195f9172ed03ac5f.jpg', '6ac8583abbad531ac84495e2.jpg', '6ac85834cc7a5a2b73475e12.jpg', '6ac8583bcc7a5a2b73475f28.jpg', '6acbe8c9bd6bb710ca4fc13e.png', '6acbe8c9195f9172ed52d037.png', '6acbee8cc478ac5535ac053c.png', '6acbee8c195f9172ed536a77.png', '6acbef68c478ac5535ac18f0.png', '6acbf29abbad531ac8950f9b.png', '6acbf2dd195f9172ed53ce9a.png', '6acbf1fabd6bb710ca50a783.png', '6ac85834bbad531ac8449522.jpg', '6ac85834cc7a5a2b73475e01.jpg', '6ac72670c478ac55353c265b.jpg',   '6acbf7e5bbad531ac89598d2.png', '6acbf7e5bd6bb710ca513950.png', '6ac85839195f9172ed03ac3f.jpg', '6ac85838cc7a5a2b73475e82.jpg', '6ac72673d5f4a8af439f5d0e.jpg', '6acb112abd6bb710ca3fd406.png', '6ac85839c478ac55355c4729.jpg', '6ac72674c478ac55353c2708.jpg', '6ac8583bbbad531ac844963f.jpg', '6ac8583b195f9172ed03ac8b.jpg', '6ac72673195f9172ede3883e.jpg', '6ac8583bbbad531ac844964a.jpg', '6ac8583bcc7a5a2b73475f28.jpg', '6ac72673bbad531ac82477a4.jpg', '6ac8583c195f9172ed03acbf.jpg', '6ac8583ccc7a5a2b73475f64.jpg', '6ac72671d5f4a8af439f5cce.jpg']);
export function optimized(url) {
  if (/^https?:\/\//i.test(url)) return url;
  const name = url.replace(CDN, '');
  if (SERVE_LCTR.has(name)) return LCTR + name;
  return OPT + name.replace(/\.[a-z]+$/i, '') + '.webp';
}

export const ASSETS = {
  postconstruccion: ['svc-postconstruccion-800.webp', '6ab171a7de8ed1c29fac079f.jpg'],
  presion: ['svc-presion-800.webp', '6ab1756e966c1acf6d443f69.jpeg'],
  comercial: ['svc-ventanas-800.webp', '6ab0c2d44091fa65e6a436d3.png'],
  industrial: ['svc-presion-800.webp', '6ab0c2d4ff484614db70610c.png'],
  residencial: ['svc-regular-800.webp', '6ab0c2d4ff484614db70610b.png'],
  conocenos: ['conocenos-900.webp', '6ab0a4884091fa65e6a1ce3d.jpg'],
  profunda: ['svc-profunda-800.webp', '6aac6cd7254a2c54081fa165.png'],
};

// Imágenes reales de la librería de medios de GHL (folder "Mantenimiento y Sellado
// de Techos", location 8OxUENFVM60EKzqsTcoD), leídas vía API (GET /medias/files).
// Asignación GLOBAL sobre las 51 imágenes: hero = orientación vertical (nativa
// h>w) y "Qué incluye" = horizontal (w>h); los nombres nombrados por servicio van
// a su servicio. Solo se reutiliza una misma foto en los dos huecos cuando la
// librería no tiene una segunda imagen relevante para esa página (oxidación,
// silicona, membrana, poliuretano, acrílico, teja, limpieza, canaletas, lavado,
// tragaluces). Ver el informe para las páginas que la librería no cubre del todo.
export const CDN = 'https://assets.cdn.filesafe.space/8OxUENFVM60EKzqsTcoD/media/';
// Archivos del propio repo publicados por GitHub (no pasan por GHL Media).
export const RAWREPO = 'https://raw.githubusercontent.com/aocpdev/Ilatek/main/';
// Imagen social dedicada por slug (og:image / twitter:image). Por defecto el
// HEAD usa el raw del hero; si el slug tiene `social` en TECHOS_IMG se usa esa foto.
export const TECHOS_IMG_SOCIAL = {
  'techos-de-madera': CDN + '6acbe702bbad531ac893ece2.png',
  'techos-de-teja': CDN + '6acbef68c478ac5535ac18f0.png',
  'techos-de-zinc': CDN + '6acbf1fabd6bb710ca50a783.png',
  'techos-planos': CDN + '6ac72670c478ac55353c265b.jpg',
  'techos-por-segmento': CDN + '6acbf7e5bd6bb710ca513950.png',
  tragaluces: CDN + '6ac72673d5f4a8af439f5d0e.jpg',
  'lavado-a-presion-techos': CDN + '6ac72674c478ac55353c2708.jpg',
  'reparacion-de-goteras': CDN + '6ac72673195f9172ede3883e.jpg',
  'reparacion-de-grietas-techos': CDN + '6ac72673bbad531ac82477a4.jpg',
  'sellado-acrilico': CDN + '6ac72671d5f4a8af439f5cce.jpg',
};
export const TECHOS_IMG = {
  techos: { hero: RAWREPO + 'assets/services-images/techos/Todos%20los%20Servicios%20de%20Mantenimiento%20de%20Techos%20en%20Puerto%20Rico%20-%20Ilatek.jpg', incl: REEMPLAZOS + 'techos-equipo.webp', heroDims: { width: 1376, height: 768 } },
  // Hero nombrado como el servicio: foto propia de Reparación de Techos (no la genérica de limpieza).
  'reparacion-de-techos': { hero: RAWREPO + 'assets/services-images/techos/Servicio%20de%20Reparaci%C3%B3n%20de%20Techos%20-%20Ilatek%20Property%20Solution%20-%201.jpg', incl: REEMPLAZOS + 'reparacion-1.webp', heroDims: { width: 1376, height: 768 }, inclDims: { width: 1200, height: 896 } },
  'reparacion-de-goteras': { hero: CDN + '6ac8583bbbad531ac844963f.jpg', incl: CDN + '6ac8583b195f9172ed03ac8b.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'reparacion-de-filtraciones': { hero: REEMPLAZOS + 'filtraciones-1.webp', incl: REEMPLAZOS + 'filtraciones-2.webp' },
  'reparacion-de-grietas-techos': { hero: CDN + '6ac8583bbbad531ac844964a.jpg', incl: CDN + '6ac8583bcc7a5a2b73475f28.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'empozamiento-de-techos': { hero: REEMPLAZOS + 'empozamiento-1.webp', incl: REEMPLAZOS + 'empozamiento-2.webp' },
  'reparacion-post-huracan': { hero: REEMPLAZOS + 'huracan-1.webp', incl: REEMPLAZOS + 'huracan-2.webp' },
  'sellado-de-techos': { hero: CDN + '6ac8583f195f9172ed03ad7b.jpg', incl: CDN + '6ac8583d89da6e6f9bc73cb9.jpg' },
  'sellado-de-silicona': { hero: REEMPLAZOS + 'silicona-1.webp', incl: REEMPLAZOS + 'silicona-2.webp' },
  'membrana-asfaltica': { hero: REEMPLAZOS + 'membrana-1.webp', incl: REEMPLAZOS + 'membrana-2.webp' },
  'recubrimiento-elastomerico': { hero: REEMPLAZOS + 'elastomerico-1.webp', incl: REEMPLAZOS + 'elastomerico-2.webp' },
  'sellado-de-poliuretano': { hero: REEMPLAZOS + 'poliuretano-1.webp', incl: REEMPLAZOS + 'poliuretano-2.webp' },
  'sellado-acrilico': { hero: CDN + '6ac8583c195f9172ed03acbf.jpg', incl: CDN + '6ac8583ccc7a5a2b73475f64.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'impermeabilizacion-de-techos': { hero: REEMPLAZOS + 'impermeabilizacion-1.webp', incl: REEMPLAZOS + 'impermeabilizacion-2.webp' },
  'techos-de-concreto': { hero: CDN + '6ac85834cc7a5a2b73475e12.jpg', incl: CDN + '6ac8583bcc7a5a2b73475f28.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'techos-planos': { hero: CDN + '6ac85834bbad531ac8449522.jpg', incl: CDN + '6ac85834cc7a5a2b73475e01.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'techos-por-segmento': { hero: CDN + '6acbf7e5bbad531ac89598d2.png', incl: REEMPLAZOS + 'industrial-1.webp', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1778, height: 1000 } },
  'techos-de-zinc': { hero: CDN + '6acbf29abbad531ac8950f9b.png', incl: CDN + '6acbf2dd195f9172ed53ce9a.png', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'techos-de-asfalto': { hero: REEMPLAZOS + 'asfalto-1.webp', incl: REEMPLAZOS + 'asfalto-2.webp' },
  'techos-de-teja': { hero: CDN + '6acbee8cc478ac5535ac053c.png', incl: CDN + '6acbee8c195f9172ed536a77.png', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'techos-de-madera': { hero: CDN + '6acbe8c9bd6bb710ca4fc13e.png', incl: CDN + '6acbe8c9195f9172ed52d037.png', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'sellado-de-techos-residencial': { hero: REEMPLAZOS + 'residencial-1.webp', incl: REEMPLAZOS + 'residencial-2.webp' },
  'sellado-de-techos-comercial': { hero: REEMPLAZOS + 'comercial-1.webp', incl: REEMPLAZOS + 'comercial-2.webp' },
  'sellado-de-techos-industrial': { hero: REEMPLAZOS + 'industrial-1.webp', incl: REEMPLAZOS + 'industrial-2.webp' },
  'inspeccion-y-mantenimiento-de-techos': { hero: CDN + '6ac85838195f9172ed03ac13.jpg', incl: CDN + '6ac85838c478ac55355c46f2.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'inspeccion-de-techos': { hero: REEMPLAZOS + 'inspeccion-1.webp', incl: REEMPLAZOS + 'inspeccion-2.webp' },
  'mantenimiento-de-techos': { hero: REEMPLAZOS + 'mantenimiento-1.webp', incl: REEMPLAZOS + 'mantenimiento-2.webp' },
  'limpieza-de-techos-y-canaletas': { hero: REEMPLAZOS + 'canaletas-1.webp', incl: REEMPLAZOS + 'canaletas-2.webp' },
  'canaletas-y-bajantes': { hero: CDN + '6ac8583a195f9172ed03ac5f.jpg', incl: CDN + '6ac8583abbad531ac84495e2.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'lavado-a-presion-techos': { hero: CDN + '6acb112abd6bb710ca3fd406.png', incl: CDN + '6ac85839c478ac55355c4729.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  tragaluces: { hero: CDN + '6ac85839195f9172ed03ac3f.jpg', incl: CDN + '6ac85838cc7a5a2b73475e82.jpg', heroDims: { width: 1200, height: 675 }, inclDims: { width: 1200, height: 675 } },
  'instalacion-y-reemplazo-de-techos': { hero: REEMPLAZOS + 'instalacion-1.webp', incl: REEMPLAZOS + 'instalacion-2.webp' },
};

// Fotos relacionadas con un slug: la portada propia de la tarjeta mas las dos fotos
// de su landing (hero e incluye), sin repetir. Alimenta el fundido interno de las
// tarjetas del hub, y vive aqui porque este archivo es el dueno del mapa de imagenes.
export function shots(slug, primary, opts = {}) {
  const t = TECHOS_IMG[slug] || {};
  if (opts.hubWebp) {
    // La portada del hub es una imagen propia (no del CDN de GHL): va primera
    // y con su respaldo en el propio CDN de GHL si existiera.
    const rest = [primary, t.hero, t.incl].filter(Boolean).filter((u) => u !== t.hero).slice(0, 2);
    return [{ webp: opts.hubWebp, raw: primary || t.hero }, ...rest.map((raw) => ({ webp: optimized(raw), raw }))];
  }
  const all = [primary, t.hero, t.incl].filter(Boolean);
  return all.filter((u, i) => all.indexOf(u) === i).map((raw) => ({ webp: optimized(raw), raw }));
}

export function pic(asset, { alt, title, badge, caption }) {
  const [webp, raw] = ASSETS[asset] || ASSETS.postconstruccion;
  return { webp: WEBP + webp, raw: RAW + raw, alt, title, badge, caption };
}

// Toda la copy genérica de cierre ("¿Por qué elegir…?") vive aquí, en META,
// y no replicada en cada entrada de data: un solo dueño por comportamiento.
const WHY_GENERIC = /^¿Por qué elegir Ilatek Techos/i;

export function mk(p) {
  const meta = META[p.slug];
  if (!meta) throw new Error(`Falta la entrada de META para el slug "${p.slug}"`);
  const noun = p.noun || p.eyebrow.toLowerCase();

  // Imagen real de GHL si el slug tiene una asignada; si no, se conserva la de kit.
  const ov = TECHOS_IMG[p.slug];
  // heroWebp/inclWebp = portada o foto propia (no viene del CDN de GHL): se usa
  // tal cual. La foto de GHL sigue siendo `raw`, el respaldo del <img>.
  const hero = ov && ov.hero ? { ...p.hero, webp: ov.heroWebp || optimized(ov.hero), raw: ov.hero, dims: ov.heroDims } : p.hero;
  const incl = ov && ov.incl ? { ...p.incl, webp: ov.inclWebp || optimized(ov.incl), raw: ov.incl, dims: ov.inclDims } : p.incl;
  const socialRaw = (typeof TECHOS_IMG_SOCIAL !== 'undefined' && TECHOS_IMG_SOCIAL[p.slug]) || null;

  const faq = (p.faq || [])
    .filter((f) => !WHY_GENERIC.test(f.q))
    .concat([{ q: meta.whyQ, a: meta.whyA }]);

  return {
    role: 'child',
    ...p,
    hero,
    incl,
    ...(socialRaw ? { socialRaw } : {}),
    noun,
    faq,
    benTitle: meta.benTitle,
    process: { title: meta.procTitle, lead: meta.procLead },
    price: meta.price,
    serviceName: meta.serviceName,
    serviceDesc: meta.serviceDesc,
    faqTitle: p.faqTitle || `Preguntas frecuentes sobre ${noun}.`,
    ctaTitle: p.ctaTitle || 'Protege tu techo antes de la próxima lluvia.',
    ctaText:
      p.ctaText ||
      `Solicita tu cotización por $50 descontables del total de ${noun} en {{custom_values.business__county_name}} y recibe precio claro y por escrito — cotización por $50 descontables del total y cobertura en los 78 municipios de Puerto Rico.`,
  };
}
