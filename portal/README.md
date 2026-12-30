# Client Portal · tema Ilatek Soft White / Dark

Capas de presentación para el **Client Portal nativo de GoHighLevel**
(`portal.ilatekpr.com`): tema **Soft White** con modo oscuro suave y sonidos de clic.

## Archivos

| Archivo | Uso |
| --- | --- |
| [ilatek-client-portal.css](ilatek-client-portal.css) | Tema Soft White + Dark para todo el portal. Pegar en **Custom CSS**. |
| [ilatek-client-portal.js](ilatek-client-portal.js) | Sonidos de clic del portal (controles nuevos y nativos) + botón de silencio. Pegar en **Custom JavaScript**. |
| [ilatek-client-portal-head.html](ilatek-client-portal-head.html) | El mismo CSS envuelto en `<style>`, por si se usa **Header Code** en lugar de Custom CSS. |
| [preview-dashboard.html](preview-dashboard.html) | Vista de referencia anterior. La fuente de verdad es el CSS. |
| [logo.png](logo.png) | Logo usado por la vista de referencia. |

La agenda de citas (pills, tabs y calendarios) vive en `../portal-agenda/`:

| Archivo | Uso |
| --- | --- |
| [../portal-agenda/ilatek-portal-agenda.css](../portal-agenda/ilatek-portal-agenda.css) | Estilos de la agenda. Pegar también en **Custom CSS** (después del tema del portal). |
| [../portal-agenda/ilatek-portal-agenda.js](../portal-agenda/ilatek-portal-agenda.js) | Comportamiento de la agenda. Pegar también en **Custom JavaScript**. |

## Dónde se instala

1. Sub-cuenta → **Memberships → Client Portal → Settings → Branding**.
2. Abre **Advanced settings**.
3. **Custom CSS**: pega `ilatek-client-portal.css` y luego `portal-agenda/ilatek-portal-agenda.css`.
   Si la cuenta no tiene Custom CSS, pega `ilatek-client-portal-head.html` completo en **Header Code**.
4. **Custom JavaScript**: pega `ilatek-client-portal.js` y luego `portal-agenda/ilatek-portal-agenda.js`.
5. Guarda y limpia la caché del portal (o abre una ventana privada).

## Qué hace el tema del portal

Cambia solo presentación:

- Lienzo blanco suave (`#f2f5f0`) con brillo muy tenue, tarjetas blancas de 24 px de radio,
  sombras difusas, botones y campos tipo pill, pestañas redondeadas.
- Barra lateral clara con el ítem activo en verde redondeado; barra superior clara y suave.
- Cubre login, tablero, comunidades, facturas, estimaciones, contratos, archivos compartidos,
  citas (FullCalendar), tablas, modales, menús y campos.
- **Modo oscuro:** cuando GHL activa el modo oscuro nativo (`html[data-theme="dark"]`), el tema
  cambia a superficies verde-carbón (`#0f1411` / `#1a221c`) con los mismos radios, sombras y
  acentos verdes. No cambia el botón nativo de modo claro/oscuro.
- No usa `display:none`, no mueve ni reordena elementos y no toca formularios, pagos ni permisos.

## Sonidos de clic

`ilatek-client-portal.js` usa Web Audio API (sin archivos ni red) con la misma escala y timbre
suave del calendario Soft de Ilatek:

- Suena en controles nuevos (pills y tabs de la agenda, que se crean después) y en los controles
  nativos del portal (menú lateral, botones, enlaces, pestañas, campos y teclado).
- Añade un botón redondo de sonido en la barra superior, junto al botón de modo claro/oscuro.
  El botón guarda la preferencia del cliente en `localStorage` (`ilatek_portal_sound`).
- Los iframes de terceros (calendario GHL) no se pueden controlar desde el JavaScript del portal;
  el calendario conserva su propio script de sonido (`../ilatek-calendar-soft-green-sound.js`).

## Ajustes rápidos

- **Radios:** `--il-radius-control`, `--il-radius-card`, `--il-radius-pill` al inicio del CSS.
- **Colores claros y oscuros:** bloque `:root:root` y `html[data-theme='dark']:root`.
- **Fuentes:** si no se quieren cargar Google Fonts, elimina el `@import` de la primera línea;
  el tema cae a system/Inter sin romperse.
- **Sonido:** `window.IlatekPortalSound.setEnabled(false)` o `setVolume(0.4)` en consola.

## Verificación hecha

Comprobado contra el portal real con el CSS y el JS inyectados (no con los bloques pegados aún en
los ajustes del portal):

- Tablero, facturas, citas, comunidades, estimaciones, contratos y archivos compartidos en claro y
  oscuro: colores, radios y sin desbordamiento horizontal.
- Login: botones pill y campos redondeados.
- Agenda `/appointments/book`: 3 pills, tabs, tarjeta clara/oscura, calendario visible y sin scroll
  interno; el clic en pills reproduce el sonido; el botón de silencio funciona y persiste.
- Móvil 390 px: tablero y reserva sin desbordamiento en claro y oscuro.

Pendiente de probar: los bloques pegados y publicados en los ajustes reales del portal, y un
iPhone/Safari real. El diseño se basó en el estilo Soft White de la agenda/calendario de Ilatek;
si hay una imagen de referencia específica, se puede ajustar la paleta.
