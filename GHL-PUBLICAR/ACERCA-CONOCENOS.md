# «Acerca de Nosotros» → `/conocenos`: propagación en GHL

Estado: 2026-11-26. **El repo y los artefactos ya están listos; el sitio publicado todavía sirve el ancla vieja** en las páginas que no se han vuelto a pegar.

## Qué pasó

El menú va dentro del Custom Code de cada página. GHL conserva el código que se pegó la última vez, aunque el repo ya tenga el enlace nuevo. Por eso el home y las páginas publicadas siguen apuntando a `/#ilatek-conocenos`.

Verificado en vivo el 2026-11-26: `/`, `/resenas`, `/limpieza-residencial`, `/techos`, `/garantia` y `/cotizacion-techos` sirven 2 enlaces al ancla vieja. `/conocenos` responde 200.

## Lote prioritario (re-pegar Custom Code completo)

| Página | Artefacto a pegar |
|---|---|
| `/` | `lote-sitio/por-pagina/001-inicio/2-CODIGO-CUSTOM-HTML.html` |
| `/resenas` | `lote-sitio/por-pagina/035-resenas/2-CODIGO-CUSTOM-HTML.html` |
| `/limpieza-residencial` | `lote-sitio/por-pagina/023-limpieza-residencial/2-CODIGO-CUSTOM-HTML.html` |
| `/techos` | `lote-sitio/por-pagina/045-techos/2-CODIGO-CUSTOM-HTML.html` |
| `/garantia` | `lote-sitio/por-pagina/010-garantia/2-CODIGO-CUSTOM-HTML.html` |
| `/cotizacion-techos` | `../cotizacion-techos/ghl-cotizacion-techos-embed.html` |

Después, el resto de las landings del lote (`por-pagina/002…055`) y las páginas EN que lleven menú.

**No uses `home-embed-001-inicio.txt` de la raíz**: es una copia vieja y revertiría el menú del home.

## Pasos en GHL

1. Abre la página → elemento **Custom Code** (o el bloque donde vive el embed completo).
2. Selecciona todo y reemplázalo por el contenido del artefacto de la tabla.
3. Guarda y espera a que el editor termine; luego **Publish**.
4. Repite por página. Empieza por el home y las de la tabla.

## Atajo si hay que arreglarlo hoy sin tocar todas las páginas

Pega esto en el **Tracking Code** del funnel (aplica a todas las páginas de ese funnel). Reescribe los enlaces viejos apenas aparecen:

```html
<script>
(function () {
  var DEST = '/conocenos';
  function fix() {
    document.querySelectorAll('a[data-ilatek-path="/#ilatek-conocenos"], a[data-ilatek-anchor="ilatek-conocenos"]').forEach(function (a) {
      a.setAttribute('data-ilatek-path', DEST);
      a.removeAttribute('data-ilatek-anchor');
      a.setAttribute('href', location.origin + DEST);
      a.setAttribute('data-es', 'Acerca de Nosotros');
      a.setAttribute('data-en', 'About Us');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fix);
  else fix();
  new MutationObserver(fix).observe(document.documentElement, { childList: true, subtree: true });
})();
</script>
```

Es un puente: retíralo cuando las páginas estén republicadas. Si el sitio usa varios funnels, repítelo en cada uno.

## Verificación

```bash
node tools/verify-about-live.mjs
# o rutas concretas:
node tools/verify-about-live.mjs / /resenas /limpieza-residencial /techos /garantia /cotizacion-techos
```

Debe terminar con `6/6 publicadas · 0 pendientes · 0 fallos` y `Destino /conocenos: 200`. Mientras el sitio siga viejo, el verificador sale con 1 y marca cada ruta como **PENDIENTE DE PUBLICAR**.
