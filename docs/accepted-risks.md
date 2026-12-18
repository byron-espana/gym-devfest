# Riesgos aceptados

Riesgos `importante` que el TL o el PO humano decidieron aceptar. El revisor de PR no los vuelve a reportar, salvo que un cambio los agrave.

| Fecha | Riesgo | Escenario | Quién lo aceptó | Hasta cuándo |
|---|---|---|---|---|
| 15 dic | Cerrar sesión no invalida el token | Un token robado sirve hasta que vence (8 h). Si eliminan al usuario o le cambian el rol, el cambio aplica de inmediato | TL (revisión de `feature/auth`) | Tabla de sesiones o `tokenVersion` |
| 15 dic | Límite de login en memoria | Con más de una instancia de la API, el límite se multiplica | TL (revisión de `feature/auth`) | Más de una instancia: moverlo a Postgres |
| 15 dic | Un centavo de IVA | Con algunos precios ($35,00) no hay una base cuyo 15 % dé exacto el IVA. La suma cuadra y el panel lo advierte, pero la factura del SRI podría rechazarlo | TL (revisión de `feature/plans`) | Decisión con contabilidad |
| 16 dic | Recepción ve montos | No ve ingresos del negocio, pero sí el monto de cada pago y la caja del día | PO (por confirmar) | Confirmación del PO |
