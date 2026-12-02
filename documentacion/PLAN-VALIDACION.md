# Plan de validación del lote · Ilatek

> **Documento único de aprobación.** Define qué significa que una página del lote esté aprobada, cómo se comprueba y cuál es el estado real a la fecha. No publica, no modifica GHL y no sustituye una revisión visual humana.
>
> **Fecha de la evidencia:** 27 de noviembre de 2026.
> **Alcance:** 110 artefactos del lote (55 ES en `GHL-PUBLICAR/lote-sitio/por-pagina` + 55 EN en `GHL-PUBLICAR/lote-en/por-pagina`).
> **Preview local:** `http://127.0.0.1:8790/__preview/` — 110 aprobadas, 0 pendientes.
> **Fuente de los comandos:** `Ilatek/package.json` y `Ilatek/tools/`. Los antecedentes de la reorganización están en `documentacion/VERIFICACION.md`; este documento manda para la aprobación del lote.

---

## 1. Qué significa que una página esté aprobada

Una página está **aprobada** cuando el artefacto que se pegaría en GHL cumple las 12 condiciones siguientes. "Aprobada" no significa publicada: significa que el artefacto es apto para publicarse. Los criterios marcados como "no aplica" en una página no cuentan como fallo; un solo criterio en rojo impide la aprobación.

1. **Regla de Custom Values creados por Axel Castro.** El artefacto contiene el puente literal `puente de custom values: versión de Axel Castro`, el marcador de runtime `ILATEK:INTERNAL-LINKS:START` y al menos 20 tokens `{{custom_values.*}}`. Los datos de negocio (municipio, teléfono, correo, URL, redes) se resuelven por Custom Values, no por texto fijo.
2. **Schema markup correcto.** Todos los bloques `application/ld+json` son JSON válido; cuando la página muestra FAQ existe un `FAQPage`; los tipos que la página declara (por ejemplo `Service`, `HouseCleaning`, `BreadcrumbList`, `FAQPage`) están presentes y no se contradicen entre sí.
3. **SEO programático con la estructura de links del proyecto.** Cada página tiene canonical propio construido con `https://{{custom_values.website_url}}/ruta`, su pareja hreflang ES/EN y `x-default` cuando corresponde; el sitemap contiene 110 URLs únicas; los enlaces internos resuelven a rutas del lote; no hay enlaces al blog retirado; la estructura de enlaces de pueblos y money se conserva sin cambios.
4. **Ruta `/ilatekpr.com/servico` activa y funcionando.** `/servico` responde con un 308 permanente hacia `/servicios`, y `/servicios` responde 200. No se sirve una copia duplicada del hub.
5. **H3 de FAQs con schema y preguntas desde Custom Values.** Cada `<details>` con `<h3>` visible tiene exactamente una pregunta homóloga en `FAQPage.mainEntity`; las preguntas usan tokens `{{custom_values.*}}`; no hay literales prohibidos, como "Puerto Rico" escrito a mano.
6. **Precios limitados a la norma del proyecto.** Todo importe visible con `$` es únicamente `$50` para agendar (descontable del servicio) o `$250` como "servicios desde". No hay otros importes ni precios por pie cuadrado.
7. **Clima devolviendo data como en Home.** La página que corresponde lleva la sección `#ilatek-clima` con `data-clima-county` resuelto al municipio del proyecto; al cargar, el embed canónico pinta temperatura, condición, lugar y hora de actualización con datos reales, igual que el Home.
8. **Footer igual a Home con su regla CSS aplicada.** El bloque `<footer id="ilatek-footer">` es idéntico al canónico de `ghl-footer-embed.html` en español (mismo hash) o conserva la estructura canónica en inglés; la regla móvil `.ilf-social a{flex:1 1 0` y `flex-wrap:nowrap` está aplicada.
9. **Sin residuos de la sección "Conócenos".** El id `ilatek-conocenos` aparece 0 veces en las páginas del lote y exactamente 1 vez en `/conocenos`; el menú enlaza `/conocenos`.
10. **Menú actualizado con Pintura Residencial.** El menú canónico contiene `data-ilatek-path="/pintura-residencial"` y un solo grupo de idioma `iln-lang` con exactamente 2 enlaces `data-ilatek-lang-link`.
11. **Hero móvil de los landings de servicios como Pintura Residencial.** En los landings de servicios, a 390 px de ancho, la imagen del hero queda debajo del H1; el artefacto trae `[class*="-hero-copy"]{display:contents}` y `[class*="-hero-card"]{order:3}`.
12. **Secciones a 100vh en desktop.** Las secciones que el proyecto marca como pantalla completa usan `min-height:100vh`; en escritorio, el alto computado coincide con el viewport y no hay alturas fijas que rompan la pantalla completa.

---

## 2. Comprobación objetiva y fallo típico de cada criterio

### 1. Regla de Custom Values

- **Comprobación:** contar en el artefacto el puente literal, el marcador `ILATEK:INTERNAL-LINKS:START` y los tokens con `grep -cE '\{\{[[:space:]]*custom_values\.'`. El panel del preview lo resume en la columna "Custom Values".
- **Pasa:** 1 puente, 1 runtime y 20 o más tokens; el panel muestra ✓.
- **Fallo típico:** página con "Juncos, Puerto Rico" o el teléfono escrito a mano en lugar del token; página sin puente o sin runtime; menos de 20 tokens.

### 2. Schema markup

- **Comprobación:** `npm run verify:schema` sobre las 110 páginas y la columna "Schema" del panel; además, parsear cada `<script type="application/ld+json">` y comprobar que existe `FAQPage` cuando hay FAQ visible.
- **Pasa:** 110/110 en el verificador y todos los bloques JSON-LD válidos; el panel muestra ✓.
- **Fallo típico:** JSON-LD con una coma o comilla rota; FAQ visible sin `FAQPage`; `@type` equivocado; schema de una página copiado con datos de otra.

### 3. SEO programático y estructura de links

- **Comprobación:** `npm test` (incluye `verify-internal-links`, `verify-page-shell`, `verify-location`, `verify-seo-integrity`, `verify-sitemap` y `apply-town-links --check`); revisar canonical y hreflang en el HEAD de cada pareja; comprobar que el sitemap tiene 110 URLs únicas y que no hay enlaces al blog.
- **Pasa:** `npm test` en EXIT 0; sitemap con 110 URLs únicas; `apply-town-links --check` con 0 cambios; canonical self y hreflang correctos.
- **Fallo típico:** canonical apuntando a `https://ilatekpr.com/...` en vez de `https://{{custom_values.website_url}}/ruta`; falta `x-default` o una pareja EN; enlace interno a una ruta que ya no existe; sitemap con sufijos heredados.

### 4. Ruta `/servico`

- **Comprobación:** `curl -s -o /dev/null -w '%{http_code} %{redirect_url}' http://127.0.0.1:8790/servico` y la misma prueba contra `https://ilatekpr.com/servico`; después comprobar que `/servicios` responde 200.
- **Pasa:** 308 con destino `/servicios` y `/servicios` 200, tanto en el preview como en producción.
- **Fallo típico:** 404; 301 a una ruta vieja; 200 sirviendo una copia duplicada; redirect solo en el preview y no en producción.

### 5. FAQ: H3, schema y Custom Values

- **Comprobación:** `npm run test:faq`, que primero exige la copia exacta de los 110 artefactos y luego acota la paridad a las 108 páginas con FAQ; el resumen debe dar `h3_sin_schema=0`, `schema_sin_h3=0`, `respuestas_divergentes=0` e `items_sin_pregunta=0`. El panel añade la columna "FAQ".
- **Pasa:** 1.052 H3 con paridad 1:1; preguntas con tokens; sin literales prohibidos.
- **Fallo típico:** se editó un H3 y no su `mainEntity`; se borró una pregunta del schema; la pregunta usa "Puerto Rico" literal en vez del Custom Value; respuesta visible distinta de la del schema.

### 6. Precios

- **Comprobación:** extraer del cuerpo visible (sin `<script>`, `<style>` ni comentarios) todos los `$` seguidos de número y comprobar que cada uno pertenece a `{50, 250}`; el panel lo hace página por página en la columna "Precios". `npm test` incluye además `verify-schema-prices`.
- **Pasa:** solo aparecen `$50` y `$250`, con el significado correcto (agendar descontable / servicios desde).
- **Fallo típico:** `$100`, `$300`, "desde $200", precio por pie cuadrado, o un importe de ejemplo que se coló en el copy.

### 7. Clima

- **Comprobación:** localizar `#ilatek-clima` y leer `data-clima-county` en el HTML servido; en un navegador headless, esperar a que `.ilcl-temp` contenga un número (no el placeholder `—`) y leer `.ilcl-cond`, `.ilcl-place` y `.ilcl-upd`. El panel resume la presencia de la sección y del atributo por municipio.
- **Pasa:** sección presente, `data-clima-county` resuelto y datos reales pintados (temperatura numérica, condición, lugar y actualización).
- **Fallo típico:** falta la sección; queda `{{custom_values.county_name_and_state}}` sin resolver; el embed queda en `—` porque la API no responde; municipio o unidad distintos del Home.

### 8. Footer canónico

- **Comprobación:** extraer `<footer id="ilatek-footer">…</footer>` y comparar su MD5 con la unidad de `ghl-footer-embed.html` para ES; para EN, comprobar la estructura canónica y las reglas CSS móviles. `node tools/sync-artifacts.mjs --check` audita las 110 copias y el panel muestra la columna "Footer".
- **Pasa:** hash idéntico en ES, estructura + regla móvil en EN, 110/110 sin problemas.
- **Fallo típico:** footer editado solo en una página; falta `.ilf-social a{flex:1 1 0` o `flex-wrap:nowrap`; el footer EN perdió `.ilf-bleed` o los dos `.ilf-list`.

### 9. Sin residuos de "Conócenos"

- **Comprobación:** contar `id="ilatek-conocenos"` en cada artefacto; debe ser 0 salvo en `/conocenos`, donde debe ser 1. Comprobar que el menú contiene un enlace a `/conocenos`. El panel lo resume en la columna "Conócenos".
- **Pasa:** 0 residuos en el lote, 1 en la página dedicada y enlace de menú presente.
- **Fallo típico:** la sección antigua sigue dentro de una landing; el menú perdió `/conocenos`; la página dedicada quedó sin su sección.

### 10. Menú con Pintura Residencial

- **Comprobación:** extraer la unidad `ilatek-nav` y buscar `data-ilatek-path="/pintura-residencial"`; contar `id="iln-lang"` (debe ser 1) y `data-ilatek-lang-link` (deben ser 2). El panel muestra la columna "Menú".
- **Pasa:** marcador de Pintura Residencial + un solo toggle ES/EN con dos enlaces.
- **Fallo típico:** menú viejo sin Pintura Residencial; dos grupos de idioma; toggle con un solo enlace; enlace a `/pintura-residencial` que no responde.

### 11. Hero móvil de los landings de servicios

- **Comprobación:** identificar los artefactos cuyo origen está bajo `servicios/`; comprobar que tienen `hero-card` y las reglas `[class*="-hero-copy"]{display:contents}` y `[class*="-hero-card"]{order:3}`. En navegador headless a 390×844, comparar la posición: la parte superior de la imagen debe ser mayor o igual que la parte inferior del H1. El panel muestra "Hero móvil".
- **Pasa:** 74/74 landings de servicios (37 ES + 37 EN) con hero y regla; geometría correcta en Pintura Residencial y en una landing de servicio como Limpieza Residencial.
- **Fallo típico:** la imagen queda arriba o al lado del headline; faltan las reglas de orden; el hero solo se corrigió en desktop; una landing de servicio quedó sin hero.

### 12. Secciones a 100vh en desktop

- **Comprobación:** buscar `min-height:100vh` y el marcador de secciones; en navegador headless a 1440×900, contar las `<section>` cuyo `getComputedStyle(...).minHeight` sea igual al alto del viewport. El panel muestra la columna "100vh".
- **Pasa:** las secciones marcadas usan 100vh y el alto computado coincide con el viewport.
- **Fallo típico:** alturas fijas en píxeles; `min-height` solo en el hero y no en las secciones marcadas; una sección nueva sin la regla; 100vh solo aplicado en móvil.

---

## 3. Estado actual por criterio

| # | Criterio | Estado | Evidencia real |
|---|---|---|---|
| 1 | Custom Values (Axel Castro) | **PASA** | Panel: 110 ✓ · 0 ✗. `grep -rl` del puente: 110/110; runtime `ILATEK:INTERNAL-LINKS:START`: 110/110. |
| 2 | Schema markup | **PASA** | `npm run verify:schema`: 110 páginas, 110/110 correctas, 0 fallos. Panel: 110 ✓ · 0 ✗. |
| 3 | SEO programático y links | **PASA** | `npm test` EXIT 0 (14/14 comprobaciones). Sitemap: 110 URLs únicas. `apply-town-links --check`: 55 artefactos, 0 cambios, 0 problemas. `verify-internal-links`: 294 archivos, 49 páginas, 17.717 anchors, normalización e idempotencia OK. |
| 4 | `/ilatekpr.com/servico` | **FALLA** | Preview: `/servico` → 308 → `/servicios` 200. Producción: `https://ilatekpr.com/servico` → **404** y `/servico/` → **404**; `www` → 301 a la variante que da 404; `/servicios` → 200. El alias no está publicado. |
| 5 | FAQ H3 + schema + Custom Values | **PASA** | `npm run test:faq` EXIT 0: 108 páginas, 1.052 H3, `h3_sin_schema=0`, `schema_sin_h3=0`, `respuestas_divergentes=0`, `items_sin_pregunta=0`. Panel: 108 ✓ · 0 ✗ · 2 n/a (páginas sin FAQ por diseño). |
| 6 | Precios $50 / $250 | **PASA** | Panel: 110 ✓ · 0 ✗. `npm test` incluye `verify-schema-prices` en verde. |
| 7 | Clima con data | **PASA** | Panel: 100 ✓ · 0 ✗ · 10 n/a. 100 artefactos con `id="ilatek-clima"` y 100 con `data-clima-county="Juncos, Puerto Rico"` resuelto. Chromium headless en Home: **85°**, **Llovizna**, **Juncos**, **Actualizado 11:55 a. m.** (no el placeholder `—`). |
| 8 | Footer canónico + CSS | **PASA** | Panel: 110 ✓ · 0 ✗. `node tools/sync-artifacts.mjs --check`: 110 artefactos, 0 problemas. |
| 9 | Sin residuo de Conócenos | **PASA** | Panel: 110 ✓ · 0 ✗. `/conocenos` responde 200; el id solo aparece en la página dedicada. |
| 10 | Menú con Pintura Residencial | **PASA** | Panel: 110 ✓ · 0 ✗. `/pintura-residencial` responde 200. |
| 11 | Hero móvil de landings de servicios | **PASA** | 74/74 landings de servicios (37 ES + 37 EN) con hero y regla de orden. Chromium 390×844: Pintura H1 termina en 194 px y la imagen empieza en 241 px; Limpieza Residencial H1 termina en 234 px y la imagen empieza en 322 px. Panel: 96 ✓ · 0 ✗ · 14 n/a (páginas sin hero). |
| 12 | Secciones 100vh en desktop | **PASA** | Panel: 110 ✓ · 0 ✗. Chromium 1440×900: Home con 7 secciones a `min-height:900px`; Pintura Residencial con 8. |

**Resumen: 11 criterios en PASA, 1 en FALLA, 0 sin verificar.**

---

## 4. Lo que sigue bloqueado

1. **Publicar el alias `/servico` en producción.** Hoy devuelve 404. Corregirlo exige publicar o configurar la redirección en GHL/producción; no se hizo porque el encargo prohíbe publicar y tocar GHL. El preview local sí lo demuestra con 308 → `/servicios`.
2. **Confirmar el estado de los 110 artefactos en producción.** El preview local no sustituye una publicación: no se desplegó nada y no se verificó el sitio productivo página por página.
3. **Revisión visual humana en dispositivos reales.** La evidencia de hero móvil, clima y 100vh se tomó con Chromium headless; no se revisó en un teléfono físico ni se validó con una persona. No se tomaron capturas en este encargo. El clima se comprobó con datos reales en el Home y la geometría móvil en Pintura Residencial y Limpieza Residencial; las demás páginas se validaron por la unidad canónica, el atributo de municipio y la regla CSS, no abriéndolas una por una.

---

## 5. Cómo se reprodujo la evidencia

```bash
# 1. Preview local (ya estaba levantado en 8790)
node tools/preview-live.mjs 8790
# panel: http://127.0.0.1:8790/__preview/

# 2. Compuertas del proyecto
npm run test:faq
npm run verify:schema
npm test

# 3. Rutas
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' http://127.0.0.1:8790/servico
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://ilatekpr.com/servico
curl -s -o /dev/null -w '%{http_code}\n' https://ilatekpr.com/servicios

# 4. Conteos usados en la tabla
grep -rl 'puente de custom values: versión de Axel Castro' GHL-PUBLICAR/lote-sitio/por-pagina GHL-PUBLICAR/lote-en/por-pagina | wc -l
grep -rl 'id="ilatek-clima"' GHL-PUBLICAR/lote-sitio/por-pagina GHL-PUBLICAR/lote-en/por-pagina | wc -l
```

La comprobación de clima, hero y 100vh se hizo con Chromium headless contra el preview local; no se añadió ningún script ni fixture al repo.

---

## 6. Reglas de este documento

- Un criterio solo pasa con evidencia leída del artefacto o del preview, no por suposición.
- Lo que no se pueda confirmar se marca **sin verificar**; no se rellena con valores inventados.
- No se debilita ningún verificador para que este plan quede en verde.
- Este documento no autoriza publicar, commitear, enviar correos ni modificar GHL.
