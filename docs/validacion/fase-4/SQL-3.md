# SQL-3 · Conciliación histórica, antecedentes y sesión

Fecha: 2026-12-11. Checkpoint de desarrollo de fases 3–5; no declara QA final ni aprobación/publicación. Se mantienen las reglas vigentes, el Inicio aprobado y los datos personales fuera de esta entrega.

## Resultado y archivos

1. Transferencias históricas: origen y destino se concilian independientemente con su último ajuste identificable. Cero, uno o ambos lados pueden conservar saldo; los otros reciben el efecto íntegro. Una cuenta inválida revierte la operación. Nuevo historial con targetAccountId, targetBefore/AfterCents y targetIncludedInAdjustmentId. Política compartida en balance-reconciliation.ts, motor en demo-operations.ts, revisión en movement-form.tsx e historial en history-list.tsx. Migración 004 agrega FKs compuestas de destino/ajuste.
2. Último pago incluido: corrección permitida solo sin cambios financieros posteriores, conservando cuenta y corte original. Se reemplaza su aplicación al compromiso y se conserva el saldo absoluto de la cuenta; original sustituido y enlace histórico. Motor en demo-finance.ts, controles de origen y evidencia en payment-flow.tsx y acceso en history-list.tsx. No se restaura un snapshot antiguo sobre movimientos posteriores.
3. Pago ya incluido en saldos: recordPaymentNote y HistoricalPaymentNote reutilizan formularios, formato COP, revisión y comando transaccional. Confirmación explícita, fecha/importe conocidos y desglose no informado. No calcula intereses históricos con tasas actuales ni marca cuotas, reduce capital o mueve cuentas/reservas. Se conserva separado de totales aplicados. La revisión financiera no aumenta por esta anotación; versión/auditoría sí. Se retira únicamente el borrador esperado y se rechaza otro concurrente. Migración 005 permite el tipo payment_note, aplicaciones propias y exportación conservan trazabilidad.
4. Asociación tardía: paymentId en recordMovement expense permite una única salida por el importe íntegro de un pago vigente con origen none. El formulario bloquea tipo/importe; permite cuenta, categoría y corte de inclusión. linkedPaymentId enlaza la salida sin modificar el pago o sus cuotas/capital; índice único/FK del mismo propietario en migración 006. En historial, el enlace se sustituye por la cuenta ya asociada. Movimiento/page.tsx, movement-form.tsx e history-list.tsx reutilizan el flujo existente.
5. Cambio de sesión: session-policy.ts comparte X-Remindme-User. El layout suministra la identidad de la pestaña y server-store la envía; database.financeOwner contrasta sesión real antes de SQL. POST sin identidad o con otra se rechaza con 401, nunca usa esa cabecera como propietario. El proveedor retira cuentas, formularios/borradores y bloquea envíos ante 401. Prueba de política y proveedor; no se declara prueba física de dos usuarios.
6. Calendario/ajustes: programación recurrente y preferencias recuperadas desde SQL; consulta de mes/detalle existente conserva cuotas cubiertas, borradores y reservas. Texto de persistencia corregido para la app real. Ajustes accesible desde el menú SessionControls y encabezados propios. Los avisos no se envían todavía.

Las migraciones 004–006 se aplicaron con el runner/checksums existentes sobre remindme/development. No borran registros ni alteran el esquema administrado de Auth. No se versionan secretos ni capturas.

## Evidencia

- SQL: **18/18** correctas en la última ejecución completa (2,4 min). Incluye todas las pruebas base más transferencias con dos cortes propios/FKs, último pago incluido corregido, antecedente sin efectos, preferencias/programación persistidas y salida vinculada única. Contextos sintéticos revertidos con ROLLBACK; sin usuarios de Auth ni semillas persistentes.
- Dominio/UI: última regresión general con **160/161** correctas. El único fallo correspondía a una expectativa del nuevo test: buscaba un heading «Pago registrado.» cuando el resultado usa el heading aprobado y el estado «Corrección confirmada». Previamente se corrigió también el paso omitido «Revisar borrador». No se modificó la UI de éxito para hacer pasar el test. Repetición del archivo afectado: **6/6 correctas**, incluida la corrección con comprobación de saldo, cuotas y original sustituido. Quedan cubiertos los 161 casos distintos entre ambas ejecuciones; no se presenta como una ejecución general 161/161 inexistente.
- Políticas de sesión, reintentos y ausencia de datos de ejemplo forman parte de la regresión. Incluye no repetir POST, mismo recibo en respuesta perdida, 401/403 y retirada del estado anterior.
- Tipos, lint y build correctos. La última compilación contiene las asociaciones, notas y precondición de identidad.
- Chrome con sesión real: Inicio vacío, menú/Ajustes y calendario vacío consultados sin crear movimientos ni cambiar preferencias. No es prueba física de iPhone ni flujo de dos cuentas.

## Puente y alcance

Cloudflared activo a localhost:3002: https://ejemplo.trycloudflare.com. Entrada 200 y API sin sesión 401; origen exacto añadido en Neon Auth y POST de inicio Google respondió 200 con salto al host Neon configurado. No se seleccionó otra cuenta ni se alteró Google Client Secret/callback. El primer intento de quick tunnel falló al recibir un id vacío; un segundo intento creó el túnel y registró conexión QUIC.

No se cargó la hoja, no se añadieron datos personales/ficticios a la app, no se borraron datos reales. Sin commit/push ni despliegue de producción. Servidor y puente quedan activos; pueden cerrarse si termina la sesión de comandos de la máquina.

## Pendiente real

Corrección de pagos con movimientos financieros posteriores: falta contrato/implementación de compensación explícita que preserve esos cálculos/aplicaciones, sin restaurar el snapshot global del pago antiguo. La corrección directa sigue bloqueada. Ejemplo para decidir: primer pago registrado por $500.000, después otro de $300.000, se descubre que el primero era $400.000; hay que decidir cómo registrar la diferencia actual sin cambiar silenciosamente el segundo pago, y con tratamiento explícito de intereses/cortes posteriores. No se ha inventado esa política.

La persistencia técnica queda probada con roundtrips SQL y aislamiento; reinicio y dos dispositivos con escrituras reales, cambio/cierre/revocación entre dos usuarios y aceptación física permanecen en QA final. No se marca aprobación del usuario. PWA/notificaciones siguen como último desarrollo antes de QA. La ayuda Guíame ya está implementada en este bloque, como se detalla abajo.


## Ayuda contextual opcional y comprobación final

ContextHelp reutiliza Modal con closeLabel contextual opcional (por defecto conserva Cerrar ajuste). Textos y secciones en src/config/help.ts. Desde el encabezado, Guíame abre pasos breves para Inicio, Mi dinero, compromisos, pagos, calendario y ajustes; nunca se abre sola ni guarda progreso, saldos o borradores. Inicio ofrece Organizar mi dinero u Organizar compromisos, con destinos según si existen entidades. Explica expresamente que se puede usar solo dinero sin compromisos y pagar compromisos sin llevar cuentas. No altera la card aprobada ni impone un tutorial.

Último build y lint correctos. Después de esa compilación: **7/7** pruebas enfocadas correctas (Guíame a 390/1440 con Axe, ausencia de overflow, Escape/foco; modal financiero a ambos tamaños; corrección incluida, asociación y antecedente). Las pruebas **10/10** de Auth/API pasaron sobre la compilación anterior a este añadido exclusivo de ayuda; Auth no se modificó después. No se volvieron a ejecutar SQL ni toda la regresión tras la ayuda, al no cambiar reglas/servidor.

Escaneo de texto sin mojibake, revisión de secretos completos en código versionable/bundles sin coincidencias y git diff --check sin errores de whitespace. Las capturas de los fallos de pruebas permanecen ignoradas; ninguna captura exitosa se generó automáticamente. Conteo agregado de solo lectura después de SQL: cero cuentas, compromisos y operaciones persistentes, sin borrar registros para obtenerlo. La cuenta personal sigue vacía.


Última protección adicional: el antecedente no puede consumir un borrador repartido entre varios compromisos; dominio lo rechaza y la UI explica por qué conserva los importes. Tipos/lint/build finales correctos y **4/4** verificaciones posteriores (Guíame móvil/escritorio y antecedente dominio/UI) correctas. En Chrome con sesión real se recargó Inicio, abrió/cerró Guíame, comprobó sus dos caminos independientes y el regreso de foco. Inicio quedó en saldo $0 sin datos ficticios. App en 3002 y túnel de esta entrega activos al finalizar.
