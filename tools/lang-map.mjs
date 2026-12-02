// Ilatek · Mapa único ES ↔ EN.
//
// Una página, un par. El slug inglés es propio (no se deriva del español) y se
// usa tanto para la URL /en/<slug> como para el archivo .en.html. El slug
// español es el que ya publica GHL; las rutas con alias (/home,
// /politica-de-privacidad, /terminos-y-condiciones) se resuelven al canónico.
//
// El runtime del menú y el generador de páginas comparten este mapa. No añadir
// pares aquí sin crear la página EN y su HEAD-TEMPLATE.

export const LANG_PAGES = [
  { es: '/', en: '/en/home', esSlug: 'home', enSlug: 'home', folder: 'home', source: 'home/es/landing-pages/home.html' },
  { es: '/airbnb-turnover', en: '/en/airbnb-turnover', esSlug: 'airbnb-turnover', enSlug: 'airbnb-turnover', folder: 'servicios/airbnb-turnover', source: 'servicios/airbnb-turnover/es/landing-pages/ghl-airbnb-turnover-landing.html' },
  { es: '/alfombras', en: '/en/carpet-cleaning', esSlug: 'alfombras', enSlug: 'carpet-cleaning', folder: 'servicios/alfombras', source: 'servicios/alfombras/es/landing-pages/ghl-alfombras-landing.html' },
  { es: '/canaletas-y-bajantes', en: '/en/gutters-and-downspouts', esSlug: 'canaletas-y-bajantes', enSlug: 'gutters-and-downspouts', folder: 'servicios/canaletas-y-bajantes', source: 'servicios/canaletas-y-bajantes/es/landing-pages/ghl-canaletas-y-bajantes-landing.html' },
  { es: '/comunidades', en: '/en/communities', esSlug: 'comunidades', enSlug: 'communities', folder: 'Comunidades', source: 'Comunidades/landing-pages/comunidades.html' },
  { es: '/conocenos', en: '/en/about', esSlug: 'conocenos', enSlug: 'about', folder: 'conocenos', source: 'conocenos/es/landing-pages/conocenos.html' },
  { es: '/electrodomesticos', en: '/en/appliance-cleaning', esSlug: 'electrodomesticos', enSlug: 'appliance-cleaning', folder: 'servicios/electrodomesticos', source: 'servicios/electrodomesticos/es/landing-pages/ghl-electrodomesticos-landing.html' },
  { es: '/empozamiento-de-techos', en: '/en/roof-ponding', esSlug: 'empozamiento-de-techos', enSlug: 'roof-ponding', folder: 'servicios/empozamiento-de-techos', source: 'servicios/empozamiento-de-techos/es/landing-pages/ghl-empozamiento-de-techos-landing.html' },
  { es: '/garantia', en: '/en/warranty', esSlug: 'garantia', enSlug: 'warranty', folder: 'garantia', source: 'garantia/ghl-garantia-embed.html' },
  { es: '/impermeabilizacion-de-techos', en: '/en/roof-waterproofing', esSlug: 'impermeabilizacion-de-techos', enSlug: 'roof-waterproofing', folder: 'categorias/impermeabilizacion-de-techos', source: 'categorias/impermeabilizacion-de-techos/es/landing-pages/ghl-impermeabilizacion-de-techos-landing.html' },
  { es: '/inspeccion-de-techos', en: '/en/roof-inspection', esSlug: 'inspeccion-de-techos', enSlug: 'roof-inspection', folder: 'servicios/inspeccion-de-techos', source: 'servicios/inspeccion-de-techos/es/landing-pages/ghl-inspeccion-de-techos-landing.html' },
  { es: '/inspeccion-y-mantenimiento-de-techos', en: '/en/roof-inspection-and-maintenance', esSlug: 'inspeccion-y-mantenimiento-de-techos', enSlug: 'roof-inspection-and-maintenance', folder: 'categorias/inspeccion-y-mantenimiento-de-techos', source: 'categorias/inspeccion-y-mantenimiento-de-techos/es/landing-pages/ghl-inspeccion-y-mantenimiento-de-techos-landing.html' },
  { es: '/instalacion-y-reemplazo-de-techos', en: '/en/roof-installation-and-replacement', esSlug: 'instalacion-y-reemplazo-de-techos', enSlug: 'roof-installation-and-replacement', folder: 'servicios/instalacion-y-reemplazo-de-techos', source: 'servicios/instalacion-y-reemplazo-de-techos/es/landing-pages/ghl-instalacion-y-reemplazo-de-techos-landing.html' },
  { es: '/lavado-a-presion', en: '/en/pressure-washing', esSlug: 'lavado-a-presion', enSlug: 'pressure-washing', folder: 'servicios/lavado-a-presion', source: 'servicios/lavado-a-presion/es/landing-pages/ghl-lavado-a-presion-landing.html' },
  { es: '/lavado-a-presion-techos', en: '/en/roof-pressure-washing', esSlug: 'lavado-a-presion-techos', enSlug: 'roof-pressure-washing', folder: 'servicios/lavado-a-presion-techos', source: 'servicios/lavado-a-presion-techos/es/landing-pages/ghl-lavado-a-presion-techos-landing.html' },
  { es: '/limpieza-comercial', en: '/en/commercial-cleaning', esSlug: 'limpieza-comercial', enSlug: 'commercial-cleaning', folder: 'categorias/limpieza-comercial', source: 'categorias/limpieza-comercial/es/landing-pages/ghl-limpieza-comercial-landing.html' },
  { es: '/limpieza-de-mudanza', en: '/en/move-in-move-out-cleaning', esSlug: 'limpieza-de-mudanza', enSlug: 'move-in-move-out-cleaning', folder: 'servicios/limpieza-de-mudanza', source: 'servicios/limpieza-de-mudanza/es/landing-pages/ghl-limpieza-de-mudanza-landing.html' },
  { es: '/limpieza-de-techos-y-canaletas', en: '/en/roof-and-gutter-cleaning', esSlug: 'limpieza-de-techos-y-canaletas', enSlug: 'roof-and-gutter-cleaning', folder: 'servicios/limpieza-de-techos-y-canaletas', source: 'servicios/limpieza-de-techos-y-canaletas/es/landing-pages/ghl-limpieza-de-techos-y-canaletas-landing.html' },
  { es: '/limpieza-estandar', en: '/en/standard-cleaning', esSlug: 'limpieza-estandar', enSlug: 'standard-cleaning', folder: 'servicios/limpieza-estandar', source: 'servicios/limpieza-estandar/es/landing-pages/ghl-limpieza-estandar-landing.html' },
  { es: '/limpieza-industrial', en: '/en/industrial-cleaning', esSlug: 'limpieza-industrial', enSlug: 'industrial-cleaning', folder: 'categorias/limpieza-industrial', source: 'categorias/limpieza-industrial/es/landing-pages/ghl-limpieza-industrial-landing.html' },
  { es: '/limpieza-profunda', en: '/en/deep-cleaning', esSlug: 'limpieza-profunda', enSlug: 'deep-cleaning', folder: 'servicios/limpieza-profunda', source: 'servicios/limpieza-profunda/es/landing-pages/ghl-limpieza-profunda-landing.html' },
  { es: '/limpieza-residencial', en: '/en/residential-cleaning', esSlug: 'limpieza-residencial', enSlug: 'residential-cleaning', folder: 'categorias/limpieza-residencial', source: 'categorias/limpieza-residencial/es/landing-pages/ghl-limpieza-residencial-landing.html' },
  { es: '/mantenimiento-de-techos', en: '/en/roof-maintenance', esSlug: 'mantenimiento-de-techos', enSlug: 'roof-maintenance', folder: 'servicios/mantenimiento-de-techos', source: 'servicios/mantenimiento-de-techos/es/landing-pages/ghl-mantenimiento-de-techos-landing.html' },
  { es: '/membrana-asfaltica', en: '/en/asphalt-membrane', esSlug: 'membrana-asfaltica', enSlug: 'asphalt-membrane', folder: 'servicios/membrana-asfaltica', source: 'servicios/membrana-asfaltica/es/landing-pages/ghl-membrana-asfaltica-landing.html' },
  { es: '/organizacion', en: '/en/home-organization', esSlug: 'organizacion', enSlug: 'home-organization', folder: 'servicios/organizacion', source: 'servicios/organizacion/es/landing-pages/ghl-organizacion-landing.html' },
  { es: '/politica', en: '/en/privacy-policy', esSlug: 'politica', enSlug: 'privacy-policy', folder: 'politica-de-privacidad', source: 'politica-de-privacidad/ghl-politica-embed.html' },
  { es: '/post-construccion', en: '/en/post-construction-cleaning', esSlug: 'post-construccion', enSlug: 'post-construction-cleaning', folder: 'servicios/post-construccion', source: 'servicios/post-construccion/es/landing-pages/ghl-post-construccion-landing.html' },
  { es: '/recubrimiento-elastomerico', en: '/en/elastomeric-coating', esSlug: 'recubrimiento-elastomerico', enSlug: 'elastomeric-coating', folder: 'servicios/recubrimiento-elastomerico', source: 'servicios/recubrimiento-elastomerico/es/landing-pages/ghl-recubrimiento-elastomerico-landing.html' },
  { es: '/reparacion-de-filtraciones', en: '/en/seepage-repair', esSlug: 'reparacion-de-filtraciones', enSlug: 'seepage-repair', folder: 'servicios/reparacion-de-filtraciones', source: 'servicios/reparacion-de-filtraciones/es/landing-pages/ghl-reparacion-de-filtraciones-landing.html' },
  { es: '/reparacion-de-goteras', en: '/en/leak-repair', esSlug: 'reparacion-de-goteras', enSlug: 'leak-repair', folder: 'servicios/reparacion-de-goteras', source: 'servicios/reparacion-de-goteras/es/landing-pages/ghl-reparacion-de-goteras-landing.html' },
  { es: '/reparacion-de-grietas-techos', en: '/en/roof-crack-repair', esSlug: 'reparacion-de-grietas-techos', enSlug: 'roof-crack-repair', folder: 'servicios/reparacion-de-grietas-techos', source: 'servicios/reparacion-de-grietas-techos/es/landing-pages/ghl-reparacion-de-grietas-techos-landing.html' },
  { es: '/reparacion-de-techos', en: '/en/roof-repair', esSlug: 'reparacion-de-techos', enSlug: 'roof-repair', folder: 'categorias/reparacion-de-techos', source: 'categorias/reparacion-de-techos/es/landing-pages/ghl-reparacion-de-techos-landing.html' },
  { es: '/reparacion-post-huracan', en: '/en/post-hurricane-roof-repair', esSlug: 'reparacion-post-huracan', enSlug: 'post-hurricane-roof-repair', folder: 'servicios/reparacion-post-huracan', source: 'servicios/reparacion-post-huracan/es/landing-pages/ghl-reparacion-post-huracan-landing.html' },
  { es: '/resenas', en: '/en/reviews', esSlug: 'resenas', enSlug: 'reviews', folder: 'resenas', source: 'resenas/ghl-resenas-landing.html' },
  { es: '/sellado-acrilico', en: '/en/acrylic-sealing', esSlug: 'sellado-acrilico', enSlug: 'acrylic-sealing', folder: 'servicios/sellado-acrilico', source: 'servicios/sellado-acrilico/es/landing-pages/ghl-sellado-acrilico-landing.html' },
  { es: '/sellado-de-poliuretano', en: '/en/polyurethane-sealing', esSlug: 'sellado-de-poliuretano', enSlug: 'polyurethane-sealing', folder: 'servicios/sellado-de-poliuretano', source: 'servicios/sellado-de-poliuretano/es/landing-pages/ghl-sellado-de-poliuretano-landing.html' },
  { es: '/sellado-de-silicona', en: '/en/silicone-sealing', esSlug: 'sellado-de-silicona', enSlug: 'silicone-sealing', folder: 'servicios/sellado-de-silicona', source: 'servicios/sellado-de-silicona/es/landing-pages/ghl-sellado-de-silicona-landing.html' },
  { es: '/sellado-de-techos', en: '/en/roof-sealing', esSlug: 'sellado-de-techos', enSlug: 'roof-sealing', folder: 'categorias/sellado-de-techos', source: 'categorias/sellado-de-techos/es/landing-pages/ghl-sellado-de-techos-landing.html' },
  { es: '/sellado-de-techos-comercial', en: '/en/commercial-roof-sealing', esSlug: 'sellado-de-techos-comercial', enSlug: 'commercial-roof-sealing', folder: 'servicios/sellado-de-techos-comercial', source: 'servicios/sellado-de-techos-comercial/es/landing-pages/ghl-sellado-de-techos-comercial-landing.html' },
  { es: '/sellado-de-techos-industrial', en: '/en/industrial-roof-sealing', esSlug: 'sellado-de-techos-industrial', enSlug: 'industrial-roof-sealing', folder: 'servicios/sellado-de-techos-industrial', source: 'servicios/sellado-de-techos-industrial/es/landing-pages/ghl-sellado-de-techos-industrial-landing.html' },
  { es: '/sellado-de-techos-residencial', en: '/en/residential-roof-sealing', esSlug: 'sellado-de-techos-residencial', enSlug: 'residential-roof-sealing', folder: 'servicios/sellado-de-techos-residencial', source: 'servicios/sellado-de-techos-residencial/es/landing-pages/ghl-sellado-de-techos-residencial-landing.html' },
  { es: '/servicios', en: '/en/services', esSlug: 'servicios', enSlug: 'services', folder: 'categorias/limpieza', source: 'categorias/limpieza/es/landing-pages/ghl-servicios-landing.html' },
  { es: '/servicios-techos', en: '/en/roofing-services', esSlug: 'servicios-techos', enSlug: 'roofing-services', folder: 'categorias/techos', source: 'categorias/techos/es/landing-pages/servicios-techos.html' },
  { es: '/techos', en: '/en/roofing', esSlug: 'techos', enSlug: 'roofing', folder: 'categorias/techos', source: 'categorias/techos/es/landing-pages/ghl-techos-landing.html' },
  { es: '/techos-de-asfalto', en: '/en/asphalt-shingle-roofs', esSlug: 'techos-de-asfalto', enSlug: 'asphalt-shingle-roofs', folder: 'servicios/techos-de-asfalto', source: 'servicios/techos-de-asfalto/es/landing-pages/ghl-techos-de-asfalto-landing.html' },
  { es: '/techos-de-concreto', en: '/en/concrete-roofs', esSlug: 'techos-de-concreto', enSlug: 'concrete-roofs', folder: 'servicios/techos-de-concreto', source: 'servicios/techos-de-concreto/es/landing-pages/ghl-techos-de-concreto-landing.html' },
  { es: '/techos-de-madera', en: '/en/wood-roofs', esSlug: 'techos-de-madera', enSlug: 'wood-roofs', folder: 'servicios/techos-de-madera', source: 'servicios/techos-de-madera/es/landing-pages/ghl-techos-de-madera-landing.html' },
  { es: '/techos-de-teja', en: '/en/tile-roofs', esSlug: 'techos-de-teja', enSlug: 'tile-roofs', folder: 'servicios/techos-de-teja', source: 'servicios/techos-de-teja/es/landing-pages/ghl-techos-de-teja-landing.html' },
  { es: '/techos-de-zinc', en: '/en/zinc-roofs', esSlug: 'techos-de-zinc', enSlug: 'zinc-roofs', folder: 'servicios/techos-de-zinc', source: 'servicios/techos-de-zinc/es/landing-pages/ghl-techos-de-zinc-landing.html' },
  { es: '/techos-planos', en: '/en/flat-roofs', esSlug: 'techos-planos', enSlug: 'flat-roofs', folder: 'servicios/techos-planos', source: 'servicios/techos-planos/es/landing-pages/ghl-techos-planos-landing.html' },
  { es: '/techos-por-segmento', en: '/en/roofing-by-property-type', esSlug: 'techos-por-segmento', enSlug: 'roofing-by-property-type', folder: 'categorias/techos-por-segmento', source: 'categorias/techos-por-segmento/es/landing-pages/ghl-techos-por-segmento-landing.html' },
  { es: '/terminos', en: '/en/terms-and-conditions', esSlug: 'terminos', enSlug: 'terms-and-conditions', folder: 'terminos-y-condiciones', source: 'terminos-y-condiciones/ghl-terminos-embed.html' },
  { es: '/tragaluces', en: '/en/skylights', esSlug: 'tragaluces', enSlug: 'skylights', folder: 'servicios/tragaluces', source: 'servicios/tragaluces/es/landing-pages/ghl-tragaluces-landing.html' },
  { es: '/ventanas', en: '/en/window-cleaning', esSlug: 'ventanas', enSlug: 'window-cleaning', folder: 'servicios/ventanas', source: 'servicios/ventanas/es/landing-pages/ghl-ventanas-landing.html' },
  { es: '/pintura-residencial', en: '/en/residential-painting', esSlug: 'pintura-residencial', enSlug: 'residential-painting', folder: 'servicios/pintura-residencial', source: 'servicios/pintura-residencial/es/landing-pages/ghl-pintura-residencial-landing.html' },
];

export const EN_SLUG = Object.fromEntries(LANG_PAGES.map((p) => [p.esSlug, p.enSlug]));
export const ES_SLUG = Object.fromEntries(LANG_PAGES.map((p) => [p.enSlug, p.esSlug]));
// Alias históricos que siguen apareciendo en el menú y el pie.
EN_SLUG['politica-de-privacidad'] = 'privacy-policy';
EN_SLUG['terminos-y-condiciones'] = 'terms-and-conditions';
EN_SLUG.home = 'home';

const splitHash = (value) => {
  const i = String(value || '').indexOf('#');
  return i < 0 ? [String(value || ''), ''] : [value.slice(0, i) || '/', value.slice(i)];
};

export function toEnglishPath(pathname) {
  if (!pathname || pathname.charAt(0) !== '/') return pathname;
  const [path, hash] = splitHash(pathname);
  const clean = path.replace(/\/+$/, '') || '/';
  if (/^\/en(?:\/|$)/.test(clean)) return pathname;
  if (clean === '/' || clean === '/home') return '/en/home' + hash;
  const page = LANG_PAGES.find((p) => p.es === clean);
  if (page) return page.en + hash;
  const parts = clean.split('/');
  const slug = parts[parts.length - 1];
  if (EN_SLUG[slug]) {
    parts[parts.length - 1] = EN_SLUG[slug];
    return '/en/' + parts.filter(Boolean).join('/') + hash;
  }
  return pathname;
}

export function toSpanishPath(pathname) {
  if (!pathname || pathname.charAt(0) !== '/') return pathname;
  const [path, hash] = splitHash(pathname);
  const clean = path.replace(/\/+$/, '') || '/';
  if (!/^\/en(?:\/|$)/.test(clean)) return pathname;
  if (clean === '/en/home') return '/' + hash;
  const page = LANG_PAGES.find((p) => p.en === clean);
  if (page) return page.es + hash;
  const parts = clean.replace(/^\/en(?=\/|$)/, '').split('/').filter(Boolean);
  const slug = parts[parts.length - 1];
  if (ES_SLUG[slug]) {
    parts[parts.length - 1] = ES_SLUG[slug];
    return '/' + parts.join('/') + hash;
  }
  return pathname;
}

export function enFileFor(page) {
  return `${page.folder}/en/landing-pages/${page.enSlug}.en.html`;
}

export function pageByEsPath(pathname) {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  return LANG_PAGES.find((p) => p.es === clean) || null;
}

export function pageByEnPath(pathname) {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  return LANG_PAGES.find((p) => p.en === clean) || null;
}
