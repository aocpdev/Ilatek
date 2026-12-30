# Ciclo de ventas Ilatek adaptado al pipeline de GHL

Fecha: 21 de diciembre de 2026
Subcuenta: Ilatek Property Solution (`8OxUENFVM60EKzqsTcoD`)
Pipeline: **Cotizaciones** (`koKZMpsg4GfYKzPkVcHb`)

## 0. Fuentes usadas

Solo documentos comerciales y de ventas de la carpeta *Ventas Y Estrategias*:

- **FLOW DE VENTAS 1** (WhatsApp / DM) — 9-dic-2026.
- **Flow de venta 2.0 🌱** — 30-ago-2026.
- **Ciclo de Venta Humano 🌀 (Método C.A.R.E.™ 2.0)** — 30-ago-2026.
- **Parámetros de Venta 💰 (Reglas operativas y comerciales ILATEK 1.0)** — 9-dic-2026.
- **Mensaje Envío de Cotización 🧾** — 9-dic-2026.
- **Preguntas de Cualificación 🤜🏻** — 1-oct-2026.

No se abrieron documentos fiscales, financieros, de nómina ni con EIN.

## 1. Principio rector

**ENTENDER → CALIFICAR → VALIDAR → RECOMENDAR → COTIZAR → CERRAR → SERVIR → DOCUMENTAR → FIDELIZAR → PREVENIR.**

Método C.A.R.E.™:
- **C — Conocer:** bienvenida, escuchar, calificar, descubrir la necesidad real, validar.
- **A — Analizar:** fotos/videos, evaluar información, evaluación presencial si hace falta, validar alcance, recomendar.
- **R — Resolver:** cotizar, presentar oferta, CTA, objeciones, cerrar, confirmar, ejecutar.
- **E — Evolucionar:** documentar, satisfacción, recurrencia, prevención, testimonio, referido, seguimiento, Property Care.

Reglas que mandan en todas las etapas:
- ILATEK recomienda; el cliente decide.
- No se inventa precio, política, disponibilidad ni inclusiones.
- No se cotiza antes de validar información ni se negocia antes de entender la objeción.
- Si falta información o el caso sale de parámetros: **DETENER → VALIDAR → ESCALAR → RESPONDER**.
- Cada conversación termina con un próximo paso claro: ¿quién debe la próxima acción, el cliente o ILATEK?

## 2. Pipeline adaptado (etapa por etapa)

Se conservan las etapas y los IDs actuales. Las etapas marcadas **NUEVA** se añaden. El orden propuesto es el de la tabla.

| # | Etapa en GHL | Estado | ID | Fase C.A.R.E. | Entra cuando | Sale cuando | Datos que deben estar completos | Siguiente paso |
|---|---|---|---|---|---|---|---|---|
| 1 | **New Lead** | Existe | `bb571230-5385-4d2e-aa20-04bd1bd7cff0` | C — Conocer (F1 Bienvenida) | Entra un lead por formulario, chat, WhatsApp, llamada o campaña. El workflow maestro crea la oportunidad aquí. | El prospecto contestó y se identificó la necesidad o el servicio. | Nombre, teléfono, municipio, servicio u origen. | Primera respuesta con SLA de 15 minutos. Pasar a Calificado. |
| 2 | **Calificado — Fotos y Datos** | **NUEVA** | — | C — Conocer + A — Analizar (F2–F6) | El prospecto contó qué necesita y se están pidiendo datos, fotos o videos. | La información quedó validada. | Tipo de propiedad, municipio/zona, tamaño, habitaciones, baños, áreas incluidas y excluidas, condición, frecuencia, fotos o videos. | Decidir: ¿información suficiente? Sí → **Cotización Enviada**. No → **Diagnóstico Agendado** (si requiere visita). |
| 3 | **Diagnóstico Agendado** (hoy *Booked Diagnóstico*) | Existe | `08498f48-169e-4fa3-8026-df1771be69c1` | A — Analizar (F5 Evaluación inicial) | La evaluación presencial es necesaria y la cita quedó confirmada. Se cobra depósito de $50 acreditable. | Se realizó la visita y se envía la recomendación. | Fecha, hora, dirección, notas de acceso, depósito de $50. | **Cotización Enviada**. |
| 4 | **Cotización Enviada** (hoy *Estimate Sent*) | Existe | `64cd2213-7ff5-439a-ac84-f6c3aece239c` | R — Resolver (F7–F8 oferta) | Se envió la recomendación y la oferta con alcance, frecuencia, precio y condiciones. Usar la plantilla *Mensaje Envío de Cotización*. | Cliente acepta → **Servicio Agendado**. No responde → **Seguimiento**. Dice no → **Perdido / No por ahora**. | Resumen de cotización, valor, ID de cotización, áreas, extras, frecuencia, tipo de servicio. | Regla: precio base ≠ precio final garantizado. No presentar un estimado como definitivo si faltan variables. |
| 5 | **Seguimiento** | **NUEVA** | — | R — Resolver (F10–F11 + F18) | Pasaron 24 horas sin respuesta o el cliente presentó una objeción. | Cliente agenda, pide cambios o dice no. | Motivo de la objeción o razón de pérdida (lista nativa de motivos de GHL). | Follow-up 24 h → 48 h → 7 días → 30 días. Si ILATEK debe algo, primero cumple. Validar → preguntar → entender → responder → volver al cierre. No bajar precio sin ajustar alcance o frecuencia. |
| 6 | **Servicio Agendado** (hoy *Service Booked*) | Existe | `cd571ac0-1a6a-4920-ad63-90c084f1a311` | R — Resolver (F9 y F12) | Cliente acepta la oferta y se confirman servicio, plan, precio, fecha, hora, dirección y depósito o pago. | Se ejecuta el servicio. | Todos los datos anteriores + fecha, dirección y depósito. | Enviar mensaje de confirmación. El workflow actual de estimado aceptado mueve la oportunidad a esta etapa. |
| 7 | **Servicio Realizado** (hoy *Service Done*) | Existe | `17e2c358-d076-45c2-85e6-da4aac6c218e` | R — Resolver (F13) + E — Evolucionar (F14) | El trabajo terminó en la propiedad. | Se envía la factura. | Trabajo realizado, observaciones, recomendaciones, próximo mantenimiento. (Aquí entra el Job Completion Form: fotos antes/después y documentos.) | **Factura Enviada**. |
| 8 | **Factura Enviada** (hoy *Invoice Sent*) | Existe | `cdb35dca-29cf-4da1-b35a-20726ab4443c` | E — Evolucionar | Se envió la factura al cliente. | Se confirma el pago → **Cerrado — Pagado - Ganado**. | Factura y método de pago (ATH Móvil, Stripe o PayPal). | Esperar pago. |
| 9 | **Cerrado — Pagado - Ganado** (hoy *Closed - Paid - Won*) | Existe | `64755a2e-3fcb-4453-9e83-65f8381cf496` | E — Evolucionar | El pago está confirmado. | Se solicita la reseña. | Pago confirmado. | **Reseña Solicitada**. |
| 10 | **Reseña Solicitada** (hoy *Review Requested*) | Existe | `d148909f-b5d7-4677-a157-302639d9beb4` | E — Evolucionar (F15 y F17) | Se pidió la reseña después de confirmar satisfacción. | Llega la reseña. | Cliente satisfecho; si hubo inconformidad, se resolvió primero. | **Reseña Recibida**. |
| 11 | **Reseña Recibida** (hoy *Review Collected*) | Existe | `d7779003-7aec-4b9b-a8d9-42d6ef6107de` | E — Evolucionar | El cliente dejó la reseña o el testimonio. | Cliente entra a plan recurrente o próximo mantenimiento. | Enlace o texto de la reseña. | **Recurrente / Property Care** o reactivación a 30 días. |
| 12 | **Recurrente / Property Care** | **NUEVA** | — | E — Evolucionar (F16 y F20) | Cliente satisfecho con plan recurrente o próximo mantenimiento programado. | Se agenda el próximo servicio o se reactiva con seguimiento. | Frecuencia, próximo mantenimiento, preferencias del cliente. | Ofrecer continuidad: Plan Bienvenida, Plan Tranquilidad, Guardianes del Hogar, Roof Care Program o Property Care Program. |
| 13 | **Perdido / No por ahora** (hoy *Lost - Void*) | Existe | `2fb2af59-86f2-4176-b3db-ccfae9853478` | Cualquiera | Cliente dice no, o tras entender la objeción no hay compatibilidad. | — | Motivo de pérdida. | Motivos nativos de GHL: **Precio, Presupuesto, Momento, Competencia, No necesita actualmente, Perdió interés, Otro**. Respetar la decisión. Re-engagement a los 30 días solo si corresponde. |

## 3. Tres rutas del prospecto

- **Acepta:** Servicio Agendado → Servicio Realizado → Factura Enviada → Cerrado — Pagado - Ganado → Reseña Solicitada → Reseña Recibida → Recurrente / Property Care.
- **Objeta:** Seguimiento (validar → preguntar → entender → responder → alternativa si aplica → volver al cierre).
- **No por ahora:** Perdido / No por ahora con motivo registrado. La puerta queda abierta; re-engagement a 30 días.

## 4. Reglas operativas que el equipo debe respetar

De *Parámetros de Venta 1.0*:

- **Horario:** lunes a sábado, 8:00 a. m. a 6:00 p. m.
- **Zonas:** Juncos, Humacao, Gurabo, Las Piedras y Caguas (enfoque). También 78 municipios; el Área Metro es selectiva y debe validarse antes de confirmar.
- **Capacidad (referencia, no garantía):** hasta 3 propiedades de mantenimiento por día; aproximadamente 1 limpieza inicial por día.
- **Depósito:** $50 para reservar, 100 % acreditable al primer servicio.
- **Pagos:** ATH Móvil, Stripe, PayPal.
- **Techos:** diagnóstico obligatorio.
- **Trabajos de campo y mantenimiento:** requieren visita a la propiedad.
- **Limpieza:** se puede cotizar remoto si el cliente completa el formulario y envía fotos o videos suficientes. En ese caso no se cobran los $50 de diagnóstico presencial.
- **Extras y exclusiones:** consultar los documentos oficiales de cada plan. No inventar.
- **Escalar:** dudas de precio, servicios fuera de parámetros, condiciones especiales, dudas de rentabilidad o alcance.

De *Preguntas de Cualificación* (para servicio de limpieza):
municipio, número de habitaciones, número de cocinas, número de salas, número de baños, número de garages o terrazas, tipo de limpieza (regular, profunda, mudanza o post-construcción) y condición de la propiedad (normal o con acumulación considerable).

## 5. Cambios exactos que faltan en GHL (todos aditivos)

1. **Añadir 3 etapas** al pipeline Cotizaciones, sin tocar los IDs existentes:
   - `Calificado — Fotos y Datos`: entre *New Lead* y *Diagnóstico Agendado*.
   - `Seguimiento`: entre *Cotización Enviada* y *Servicio Agendado*.
   - `Recurrente / Property Care`: entre *Reseña Recibida* y *Perdido / No por ahora*.
2. **Renombrar** las etapas existentes para que el equipo lea la terminología del ciclo (el ID no cambia; los workflows actuales siguen funcionando):
   - Booked Diagnóstico → Diagnóstico Agendado
   - Estimate Sent → Cotización Enviada
   - Service Booked → Servicio Agendado
   - Service Done → Servicio Realizado
   - Invoice Sent → Factura Enviada
   - Closed - Paid - Won → Cerrado — Pagado - Ganado
   - Review Requested → Reseña Solicitada
   - Review Collected → Reseña Recibida
   - Lost - Void → Perdido / No por ahora
3. **Configurar motivos de pérdida** en el pipeline: Precio, Presupuesto, Momento, Competencia, No necesita actualmente, Perdió interés, Otro.
4. **Datos:** se reutilizan los campos existentes de contacto y oportunidad (tipo de servicio, municipio, zona, habitaciones, baños, pies cuadrados, áreas, extras, tipo de propiedad, frecuencia, notas de acceso, resumen de cotización, ID de cotización, valor de oportunidad, depósito requerido, intención, urgencia, duración estimada, lead score). No se crean campos nuevos en este paso.
5. **Workflows:** los actuales que mueven la oportunidad por etapa (lead nuevo, estimado aceptado, factura enviada, factura pagada, pedir reseña, reseña recibida) se mantienen tal cual. Las nuevas etapas se usan de forma manual o con el bot mientras se decide si se automatizan.

Nota: el editor de pipelines de GHL no tiene endpoint en la API v2; los cambios de etapas, orden y motivos de pérdida se hacen en la interfaz de GHL (Oportunidades → Pipeline → Editar).
