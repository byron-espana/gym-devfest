# Decisiones pendientes del PO

Lo que el código decidió sin el PO, o lo que una revisión dejó abierto. Una HU que toque estos temas los resuelve primero.

## Suscripciones y pagos
- Solo la dueña cancela y deshace.
- Sin días de gracia: vence el mismo día del cobro. Un primer pago con fecha atrasada puede dejarla vencida el día del alta.
- Un pago atrasado empieza el nuevo periodo en la fecha que escribe recepción (hasta 31 días atrás): recepción puede mover el día de cobro.
- Una sola suscripción abierta por socio. Monto fijo: sin pagos parciales.
- Cambio de plan durante el periodo pagado: hoy no se puede. ¿Se permite y cómo se prorratea?
- Corregir un pago mal registrado: hoy nadie puede, ni la dueña. Propuesta: anulación como registro nuevo, solo la dueña. Tampoco se avisa si se repite un número de comprobante.

## Caja del día
- Hoy suma por fecha del pago, no por día en que se registró: un pago con fecha de ayer cambia la caja de ayer, y uno de hace 31 días puede tocar un mes cerrado.
- Con más de 8 cobros los totales están bien, pero no hay cómo ver la lista completa para cuadrar.

## Sitio y acceso
- El login del sitio de Gym DevFest acepta usuarios de cualquier negocio (la directora de Academia Demo entra a su propio panel). ¿Cada sitio solo deja entrar a su personal?
- Bloqueo por cuenta: 5 intentos fallidos cada 15 minutos dejan fuera a la dueña aunque sepa su contraseña. Alternativa: limitar por correo e IP con espera progresiva.
- Hoy cualquier negocio con slug tiene sitio público. ¿Cada negocio debe aceptarlo (`public_site_enabled`)? Importa si la API llega a tener URL pública.

## Seguridad (auditoría del 17 dic)
- Hosting: el panel debe ir detrás de un proxy que agregue la IP del navegador a `X-Forwarded-For`; si no, el límite por IP se puede saltar.
- CSP completa (scripts con nonce): hoy solo se bloquean iframes, `base-uri`, `form-action` y `object`. Revisarla cuando llegue un proveedor con scripts propios.

## Deuda técnica
- El service de suscripciones consulta con Prisma directamente, contra ADR-0002. Mover las consultas al repositorio o registrar la excepción.
