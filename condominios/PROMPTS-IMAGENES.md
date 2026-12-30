# Prompts de imágenes — Landing de condominios (nivel editorial)

Archivo de la landing: `condominios/landing-pages/ghl-condominios-landing.html`

Los prompts están en inglés porque los modelos (Midjourney, Flux, DALL·E, Firefly) responden con más
precisión a vocabulario fotográfico en inglés. Cada bloque se pega completo: **escena + bloque maestro +
negativo**.

---

## 0. Cómo se usan

1. Pegar el prompt de la escena, seguido del **bloque maestro** (sección 1).
2. Pegar el **negativo** en el campo negativo del modelo (o al final con `--no` en Midjourney).
3. Generar 4 variaciones, elegir una y escalarla. No reutilizar una toma para dos slots.
4. Exportar en **WebP calidad 82, sRGB, 2400 px de ancho** (hero y OG en JPG para compatibilidad).
5. Subir al CDN que ya usa el sitio y sustituir en el `<style>` de la landing:

```css
--ilc-img-hero:none;      /* → url('https://…/hero-lobby-condominio.webp') */
--ilc-img-unidades:none;  /* → url('https://…/unidad-limpia.webp') */
```

Mientras estén en `none`, el degradado de marca hace de respaldo y la página no se ve rota.

**Consistencia de set:** todas las tomas son del mismo edificio ficticio. Terrazo claro, marcos de
aluminio negro, paredes hueso, un acento verde profundo (plantas o uniforme), luz de mañana caribeña.
Eso hace que la página parezca un portafolio y no un collage de stock.

---

## 1. Bloque maestro (añadir al final de cada escena)

> Editorial architectural photography for a premium property-management brand. Full-frame sensor,
> 35 mm lens, f/5.6, ISO 100, 1/125 s, tripod, perfectly level verticals, natural light only, soft
> directional Caribbean morning sun through glass, 5600 K, gentle shadow roll-off, clean whites,
> restrained contrast, true-to-life color, micro-texture detail on terrazzo, brushed aluminum, matte
> tile and glass. Calm, empty, freshly cleaned, nothing out of place. Photorealistic editorial
> photograph, not CGI, no HDR halos, no vignette, no grain.

## 2. Negativo (usar en todos)

> text, letters, numbers, signage, logos, brand marks, watermarks, UI overlays, captions, people,
> faces, hands, photographer reflection, fisheye, wide-angle distortion, tilted verticals, oversaturated
> colors, HDR, heavy vignette, plastic-looking surfaces, clutter, trash, stains, wet floors with debris,
> cartoon, illustration, 3D render, CGI, low resolution, motion blur, duplicate objects

---

## 3. Imágenes prioritarias (las que la página necesita ya)

### 3.1 Hero — `hero-lobby-condominio.webp`  · LA MÁS IMPORTANTE

**Slot:** franja visual del hero, debajo del titular. **1160 × 384 en desktop (3:1)** y 390 × 236 en
móvil (1.65:1), siempre con recorte central (`background-size:cover; center`). Por eso: una sola toma
panorámica, asunto centrado, laterales prescindibles, y el 15% superior e inferior sin nada crítico —
el móvil recorta los lados y el desktop recorta arriba y abajo.
**Formato de entrega:** 3:1 exacto, 2400 × 800 px (o 3000 × 1000 si el modelo lo permite), WebP 82.

> Ultra-wide panoramic photorealistic editorial photograph of a pristine modern condominium lobby in
> Puerto Rico, composed as a horizontal band. Polished cream terrazzo floor with a soft even sheen and
> no clutter reflections, warm off-white walls, floor-to-ceiling glass entry doors with slim black
> aluminum frames, a minimal light-oak reception desk placed just right of center, one sculptural
> tropical plant in a matte ceramic pot at center-left, a discreet brushed-steel mail panel. Late-morning
> Caribbean sun comes through the glass from the right, casting long soft shadows across the floor; the
> air feels cool and quiet. Composition: single horizontal line of interest across the middle third,
> symmetrical perspective, vanishing point centered, generous empty floor in the lower band, plain wall
> in the upper band, nothing important at the far left or right edges. 24 mm lens, f/8, eye level, level
> verticals, no distortion at the frame edges. Palette: warm white, pale grey, one desaturated deep
> green accent. [MASTER BLOCK] [NEGATIVE]

**Ajustes si el modelo falla:**

- Sale un gran angular deformado → añadir “architectural tilt-shift look, corrected verticals, no
  converging lines”.
- El verde satura → “desaturated deep green, like a monstera leaf in shade”.
- Si la toma queda muy apaisada y vacía: “add a slim bench on the left third, still empty, matte wood”.
- Si tu modelo no acepta 3:1, genera 21:9 (2560 × 1097) y recorta a 2400 × 800 centrado: la franja
  central es la que se ve.

### 3.2 Open Graph — `og-condominios-1200x630.jpg`

**Slot:** vista previa social. **Formato:** 1200 × 630 exactos (1.91:1), JPG.
**Encuadre:** el tercio izquierdo debe quedar vacío para superponer el titular.

> Photorealistic editorial photograph of the same modern condominium lobby, composed for a social
> card: the left third is a clean off-white wall washed by soft morning light with nothing on it, the
> right two thirds show glass entry doors with black aluminum frames, polished terrazzo and one
> tropical plant. Shot on a 35 mm lens at f/5.6, eye level, level verticals, natural light, calm and
> empty. Palette warm white, pale grey, deep green accent. [MASTER BLOCK] [NEGATIVE]

### 3.3 Unidad limpia — `unidad-limpia.webp`

**Slot:** tarjeta ancha “Unidades y apartamentos” (si se separa en imagen) y redes.

> Photorealistic editorial photograph of a bright, empty condominium apartment right after a deep
> clean, ready for move-in. Light oak floors with no dust, an immaculate small kitchen with white
> quartz countertop and matte white cabinets, tall windows with sheer white curtains lifted by the
> trade wind, soft Caribbean daylight filling the room. Minimal composition: one counter run, one
> window, generous empty floor, nothing on surfaces. Shot on a 24 mm lens at f/5.6, eye level, level
> verticals, true-to-life color, no lens flare. Palette white, warm oak, pale green outside the glass.
> [MASTER BLOCK] [NEGATIVE]

---

## 4. Imágenes de sección (siguiente lote)

### 4.1 Pasillos y ascensores — `pasillos-ascensores.webp` · 4:3

> Photorealistic editorial photograph of an immaculate condominium corridor in one-point perspective.
> Light porcelain tile floor freshly mopped with a subtle even sheen, bone-white walls without scuffs,
> a continuous brushed-steel handrail catching a soft highlight, flush LED downlights, and a brushed
> stainless elevator door at the far end with a clean black call plate. Late-morning light spills from
> a window at the left. No people, no signage, no door numbers. 35 mm lens, f/4, eye level, level
> verticals, calm and silent. [MASTER BLOCK] [NEGATIVE]

### 4.2 Amenidades: gimnasio — `amenidades-gimnasio.webp` · 3:2

> Photorealistic editorial photograph of a small condominium fitness room after cleaning: three cardio
> machines aligned, weight bench, spotless mirrors with no fingerprints, matte rubber floor with a
> faint vacuum pattern, folded white towels stacked on a slim shelf, a window with palm fronds outside.
> Soft diffused daylight, low contrast, quiet order. No people, no brand names on equipment. 24 mm lens,
> f/5.6, eye level. [MASTER BLOCK] [NEGATIVE]

*Para el equipo, indicar “unbranded matte black equipment, no visible logos”.*

### 4.3 Exteriores: lavado a presión — `exteriores-lavado.webp` · 3:2

> Photorealistic editorial photograph of a cleaning technician in a dark green uniform, black rubber
> boots and gloves, pressure-washing a condominium walkway. A clearly visible clean strip of pale
> concrete contrasts with the still-dull section ahead; fine water spray frozen at 1/2000 s catches the
> afternoon light. Face out of frame or turned away, no visible logo. Background: black metal fence,
> clipped tropical hedge, building wall softly out of focus. 50 mm lens, f/2.8, late-afternoon sun,
> warm shadows. [MASTER BLOCK] [NEGATIVE]

### 4.4 Baños comunes — `banos-comunes.webp` · 3:2

> Photorealistic editorial photograph of a spotless shared condominium restroom: white porcelain
> lavatory, chrome faucet without water spots, clean mirror with a soft edge highlight, full soap
> dispenser, matte grey floor tile, one small green plant. Even soft light, clean whites, no harsh
> reflections, no people, no signage. 35 mm lens, f/4, eye level. [MASTER BLOCK] [NEGATIVE]

### 4.5 Detalle de calidad — `detalle-microfibra.webp` · 16:9

> Macro photorealistic photograph of a hand in a nitrile glove wiping a brushed stainless handrail with
> a folded microfiber cloth, the corridor reflected in the metal. Very shallow depth of field, soft
> side light, a few tiny water droplets, crisp textile texture. No face, no logo, no text. 85 mm macro
> lens, f/2.8, natural light. [MASTER BLOCK] [NEGATIVE]

### 4.6 Piscina y terraza (opcional, redes) — `piscina-terraza.webp` · 3:2

> Photorealistic editorial photograph of a condominium pool deck at 8 a.m., before residents arrive:
> still turquoise water with clean tile edge, six lounge chairs aligned with folded white towels, wet
> concrete still drying in patches, palm shadows across the deck, low sun. No people, no floats, no
> signage. 35 mm lens, f/8, eye level, calm and pristine. [MASTER BLOCK] [NEGATIVE]

---

### 4.7 Exterior del condominio — vista de dron · `exterior-dron.webp` · 3:2

**Slot:** banda ancha de contexto (sección de zonas o apertura de “qué limpiamos”), también sirve de
portada para redes y para el bloque de “llegamos a 78 municipios”. **Formato:** 3:2, 2400 × 1600 px.
**Encuadre:** 45° oblicuo, horizonte recto, el edificio en el tercio izquierdo y mar/vegetación a la
derecha; el estacionamiento y el acceso deben verse impecables, porque son la prueba visual de la
limpieza.

**Bloque maestro propio (el de la sección 1 es de cámara en tierra; usa este para dron):**

> Editorial aerial real-estate photography for a premium property-management brand. Professional
> drone, 24 mm equivalent, f/4, ISO 100, 1/500 s, three-axis gimbal, perfectly level horizon, altitude
> 40 m, oblique 45-degree view, natural Caribbean morning light, 5600 K, clean whites, restrained
> contrast, true-to-life color, crisp texture on terrazzo, stucco, tile and brushed metal. Calm,
> pristine, everything in its place. Photorealistic aerial photograph, not CGI, no HDR halos, no
> vignette, no grain.

> Photorealistic aerial drone photograph of a well-maintained mid-rise condominium complex in Puerto
> Rico at 8 a.m., shot at a 45-degree oblique angle. Four-story building in warm cream stucco with slim
> black aluminum railings and clean glass balconies, a freshly swept tiled entrance driveway with
> crisp painted markings, clipped green lawn and trimmed hedges, three tall palms, a turquoise pool
> deck with aligned lounge chairs and folded white towels, pale terrazzo walkways with no stains, a
> small parking area with tidy lined spaces and a few neutral cars. The Atlantic appears as a calm band
> on the right edge, soft haze on the horizon. Everything reads immaculate: no debris, no stains, no
> clutter, no people, no signage. Composition: building on the left third, grounds and pool in the
> center, ocean and sky on the right, horizon level, straight verticals, no lens distortion. Palette:
> warm cream, clean white, clipped green, turquoise, deep blue. [BLOQUE MAESTRO DRON] [NEGATIVO]

**Añadir al negativo en dron:** `drone props, propeller shadows, lens flare, sun in frame, motion blur, duplicated balconies, bent horizon, exaggerated wide-angle perspective, CGI towers, empty dirt lots, construction, parked junk cars`.

**Ajustes:**

- Si el edificio sale genérico de render → “real stucco texture with subtle weathering, authentic
  Caribbean residential architecture, no glass skyscraper”.
- Si el mar domina → “ocean as a narrow band on the right edge only, buildings and grounds fill 80% of
  the frame”.
- Versión atardecer para redes: “golden-hour light, warm 4200 K, long palm shadows on the lawn, pool
  lights on”.
- Versión vertical 4:5 para Instagram: mismo prompt, “portrait orientation, building fills the upper
  two thirds, pool deck in the lower third”.

## 5. Variantes útiles (mismo prompt, distinto momento)

- **Atardecer:** cambiar “morning sun” por “late golden-hour light, warm 4200 K, long shadows” y bajar
  un punto la saturación del verde. Sirve para redes, no para el hero (rompe la paleta blanca).
- **Con equipo:** añadir “two cleaners in dark green uniforms working in the background, faces not
  visible, motion natural” solo para la sección de proceso o posts de “detrás de cámaras”.
- **Antes/después:** generar la misma escena dos veces cambiando “freshly cleaned” por “dull, lightly
  soiled surfaces, no trash” y componer el split en diseño, nunca pedirle el split al modelo.

## 6. Checklist antes de aprobar una imagen

- [ ] Verticales rectas y sin distorsión de gran angular.
- [ ] Cero texto, letreros, números de puerta, logos o marcas de equipo.
- [ ] Ningún rostro ni mano protagonista (salvo el detalle macro con guante).
- [ ] El piso se ve limpio y sin objetos sueltos; nada de cubos, trapeadores ni botellas.
- [ ] La luz es natural y coherente con las demás tomas del set.
- [ ] El tercio inferior del hero queda simple (ahí va la tarjeta de vidrio).
- [ ] Exportada en sRGB, ≤ 350 KB para hero, ≤ 180 KB para el resto.
