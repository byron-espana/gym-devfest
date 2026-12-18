# Reglas de la empresa

Reglas fijas que no se negocian en cada HU: el PO no las olvida, el TL las revisa, desarrollo las implementa y QA las prueba.
Las skills por rol leen este archivo. Si una HU choca con una regla, la duda vuelve al PO; no se resuelve en el código.

## R1. Datos personales (LOPDP, Ecuador)

Aplica a toda función que pida, guarde o muestre datos de una persona: nombre, cédula o pasaporte, teléfono, correo, dirección, datos de pago.

1. **Consentimiento explícito.** Antes de guardar datos, la persona marca una casilla **obligatoria y sin marcar por defecto**, con un texto del negocio que dice qué datos se piden, para qué y cómo pedir que se borren. Sin la casilla no se guarda nada.
2. **Evidencia.** Se guarda quién aceptó, cuándo (fecha y hora), qué versión del texto aceptó y por qué canal (sitio o recepción).
3. **Finalidad.** Los datos se usan solo para lo que dice el texto. Publicidad o mensajes de promoción piden **otra** casilla, aparte y opcional.
4. **Lo mínimo.** Solo se piden los datos que la finalidad necesita. Un dato "por si acaso" no entra.
5. **Quién ve.** Cada HU dice qué rol ve los datos. Ningún otro negocio los ve jamás.
6. **Fuera de los registros.** Cédulas, teléfonos y correos no van a logs, mensajes de error, analítica ni capturas de pantalla.
7. **Terceros.** Solo reciben datos los proveedores necesarios para la finalidad, y el texto de consentimiento lo dice.
8. **Derechos.** La persona puede pedir ver, corregir o borrar sus datos. La HU dice por qué canal y quién lo atiende.
9. **Conservación.** Se define cuánto tiempo se guardan. Los datos de demos y pruebas se borran al terminar.

**Por rol:**
- **PO:** toda HU con datos personales lleva un escenario con la casilla y uno de rechazo sin ella, y dice quién ve los datos. Lo que falte va a preguntas abiertas.
- **TL:** sin consentimiento y evidencia, el refinamiento no pasa y el PR es `bloqueante`.
- **Desarrollo:** guarda la evidencia del consentimiento con el registro, valida la casilla en el servidor (no solo en el navegador) y no escribe datos personales en logs.
- **QA:** prueba enviar sin casilla (desde el navegador y llamando directo), que la evidencia quede guardada y que los logs no muestren datos personales.

## R2. No revelar a externos quién es cliente

Una pantalla o respuesta pública (sin sesión) nunca permite saber si una persona es cliente, ni qué tiene contratado. Si no, alguien puede probar cédulas o teléfonos uno por uno y armar la lista de clientes.

1. **Misma respuesta para todos.** Antes de una acción que cueste algo al que pregunta (un pago, un código enviado a su propio teléfono), la respuesta es igual exista o no la persona: mismo texto, mismo estado HTTP y tiempo parecido.
2. **Validar formato, no existencia.** Sin sesión se valida que la cédula o el teléfono estén bien escritos, no si están registrados.
3. **Lo que no cuadra pasa a una persona.** Si el caso no se puede resolver solo, se muestra un mensaje genérico sin el motivo, y el personal lo ve con detalle en el panel para cerrar la venta o la atención.
4. **Límites.** Toda ruta pública que reciba datos de personas tiene límite por minuto.

**Por rol:**
- **PO:** ningún criterio de una pantalla pública dice "ya existe", "ya eres socio" o "ese teléfono es de otra persona". Si el negocio necesita resolver esos casos, van a un escenario para el personal.
- **TL:** un mensaje o código de estado distinto según exista la persona es `bloqueante`.
- **Desarrollo:** las rutas públicas no consultan existencia antes de que la persona pague o se verifique; los errores públicos son genéricos.
- **QA:** prueba la misma pantalla con un documento de cliente y otro inexistente: texto, estado y tiempo iguales.
