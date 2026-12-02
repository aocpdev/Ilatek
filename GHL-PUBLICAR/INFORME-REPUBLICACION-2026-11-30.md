# Republicación del lote — 30 de noviembre de 2026

**Alcance:** 110 páginas del sitio principal (55 ES en `lote-sitio`, 55 EN en `lote-en`).
**Resultado:** 110/110 publicadas y verificadas en vivo, 0 fallas.

## Qué entró en esta publicación

1. **CTAs de cotización y empleo a la raíz.** `/cotizacion`, `/cotizacion-techos`,
   `/cotizacion-pintura`, `/reclutamiento-empleo` y `/reclutamiento-empleo-techos`
   resuelven siempre a `https://ilatekpr.com/...`, nunca al subdominio del municipio.
   El resto de los enlaces internos sigue resolviendo en el dominio actual.
2. **Widget de clima**: `data-clima-base="https://ilatekpr.com"` en las páginas que lo
   usan, para que su CTA tampoco salte al subdominio.
3. **Comunidades**: título/meta/H1/reviews sin el Custom Value de localidad; la
   localidad queda solo en el FAQ, el bloque de clima y el párrafo portador oculto.

## Verificación

- Auditoría HTTP de las 110 URLs: 200, runtime nuevo presente, CTA de empleo a la raíz,
  sin `website_url}}/reclutamiento` crudo, base de clima aplicada. 110/110.
- Navegador real (Chrome, perfil `chrome-cdp`):
  - `/garantia`: CTAs → `https://ilatekpr.com/cotizacion[-techos]` y
    `https://ilatekpr.com/reclutamiento-empleo[-techos]`.
  - `/comunidades`: título «Comunidades en Puerto Rico | Ilatek Property Solution»,
    CTAs a la raíz.
- Las 6 páginas legales (`/garantia`, `/politica`, `/terminos` y sus versiones EN) sirven
  tokens `{{custom_values.*}}` dentro del Custom Code: es el comportamiento documentado
  (GHL no expande tokens ahí) y el puente los resuelve al cargar (medido: 140 → 73
  restantes en el DOM, todos en atributos internos del puente; los 63 hrefs del nav
  quedan resueltos y los CTAs apuntan a la raíz).

## Registro y respaldo

- Copia del contenido anterior de cada página:
  `GHL-PUBLICAR/backups/republicacion-2026-11-30-ui-cta/<lang>-<slug>.html` (110 archivos).
- En esa misma carpeta quedaron los registros del lote: `.tmp-republish-cta-*.log`,
  `.tmp-republish-cta-resume-*.log` y `.tmp-republish-state-cta*.json`.

## Pendiente detectado: subcuentas municipales

Los 78 municipios son **subcuentas de GHL** con su propia copia del Website. Esta
republicación cubrió solo la cuenta principal (`8OxUENFVM60EKzqsTcoD`), así que las
copias de los subdominios siguen con el runtime anterior:

```
juncos.ilatekpr.com/home    → CTAs a https://juncos.ilatekpr.com/cotizacion...
adjuntas.ilatekpr.com/home  → idem
caguas.ilatekpr.com/home    → idem
```

Para que la regla «nunca el subdominio» aplique también ahí hay que republicar el mismo
lote en cada subcuenta (78 × 110 páginas, con el token de cada location). Queda fuera de
esta corrida por volumen; se puede hacer por ventanas de municipios si se aprueba.
