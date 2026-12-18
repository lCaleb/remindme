# Contrato del núcleo financiero en servidor

Actualizado: 2026-12-11. Migraciones 001–007 aplicadas en Remindme/development, sin semillas. Evidencia del núcleo en [SQL-2.md](../validacion/fase-4/SQL-2.md) y de correcciones en [CORRECCIONES.md](../validacion/fase-4/CORRECCIONES.md). No reemplaza el QA final.

## Identidad y transacción

La sesión verificada por Neon Auth proporciona session.user.id. Nunca se acepta ownerId del navegador ni se utiliza el correo como propietario. Cada transacción fija app.user_id con set_config local, usa el mismo cliente hasta COMMIT/ROLLBACK y libera el contexto al terminar. El rol remindme_runtime no tiene BYPASSRLS, DDL, administración ni acceso a neon_auth o metadatos de migraciones. La credencial SQL es privada: RLS complementa la sesión del servidor, no la sustituye.

Las 14 tablas financieras tienen owner_id y RLS habilitado y forzado: workspaces, accounts, categories, commitment_types, counterparties, audit_events, command_receipts, working_state, commitments, installments, interest_conditions, operations, operation_applications y reservations. Referencias relacionales con propietario e id. Las referencias internas del cuerpo JSON también se validan contra las entidades del propietario en las reglas del servidor.

Los cuerpos JSONB de compromisos/operaciones conservan el contrato del dominio y sus instantáneas históricas. No son un snapshot financiero enviado libremente por el cliente: se calculan en servidor y tienen proyecciones SQL de dinero, ids, fechas y referencias, con cuotas, tasas y aplicaciones en tablas relacionadas. El cuerpo de un movimiento confirmado no se reescribe; solo puede cambiar status dentro de la corrección permitida. Auditoría, recibos y aplicaciones son append-only para runtime. Solo programación/condiciones/reservas reemplazables admiten DELETE dentro de comandos validados; no se borran cuentas ni historial.

El workspace se bloquea para serializar comandos del mismo usuario. La lectura conserva un bloqueo compartido: versión, cuentas y demás tablas pertenecen a una vista coherente. Estado, operación/aplicaciones, saldos, reservas, revisión, auditoría y recibo se guardan en una sola transacción. Un fallo provoca ROLLBACK, no un éxito parcial. Se acotan tiempos de sentencia y bloqueo.

## Dinero, fechas y condiciones

Dominio/UI: centavos enteros seguros, límite de 1.000.000.000.000 centavos ($10.000.000.000 COP). finance-contracts.ts convierte con BigInt; no hay redondeo implícito ni parser NUMERIC global a float. SQL usa dominio cop_amount sobre NUMERIC sin escala coercitiva, con signo/límite/escala máxima de dos decimales. Se rechazan fracciones de centavo.

En el wire JSON, los campos cuyo nombre termina en Cents son texto decimal COP: dominio 8500050 ↔ "85000.50". Null conserva desconocido y cero conserva conocido. finance-wire.ts es compartido por API/proveedor/exportación; rechaza campos de prototipo y profundidad excesiva. Los argumentos posicionales primitivos de comandos conservan sus unidades de dominio (centavos cuando corresponda); no son campos Cents. Los formularios sin confirmar son opacos y no se convierten ni se aceptan como saldos confirmados.

Fechas financieras DATE/YYYY-MM-DD sin conversión de zona del driver. Hoy por defecto en America/Bogota. Creación/auditoría TIMESTAMPTZ, exportadas como UTC. Interés mensual o anual efectivo con vigencia; null indica desconocido. Tasas hasta 1000 y seis decimales, alineadas con UI. Se reutiliza la estimación 30/360 existente, no una liquidación bancaria universal. Solo capital aplicado reduce capital de deuda; desglose y condiciones de pagos anteriores quedan preservados.

## Comandos y revisiones

GET /api/finance requiere sesión y devuelve {version,state}. Un usuario nuevo obtiene colecciones vacías y ajustes por defecto, sin cuenta/tipo/contraparte ficticios. Solo se crea su workspace si hace falta. No se importa localStorage ni se usa una respuesta de ejemplo como fallback.

POST /api/finance requiere X-Remindme-User con la identidad de la pestaña (comparada con la sesión real antes de SQL, nunca utilizada para elegir propietario), mismo Origin, application/json y cuerpo hasta 512 KiB. Sobre: {id: UUID, expectedVersion: entero, command: {action, args}}. No acepta propietario ni snapshot completo. Acciones permitidas: recordPaymentNote, saveAccount, saveCategory, saveCommitmentType, saveCounterpart, associateCounterpart, saveCommitment, adjustCommitmentFinance, adjustBalance, recordMovement, confirmPayment, beginCorrection, reserveMoney, releaseReservation, startReservedPayment, saveSettings y working. No se ejecutan nombres arbitrarios ni código del navegador.

Se reutilizan los helpers del dominio, rastreando la intención fuera del estado con finance-command.ts. En servidor, el comando se recalcula contra el estado SQL bloqueado, se restaura/valida y se comprueban referencias del propietario. Confirmación y allowZero requieren booleanos explícitos. UUIDs, importes, fechas, nombres, programación y referencias siguen sus límites; hasta 2400 cuotas. Nombres de tipos son libres y separados de reglas financieras. Cuenta nueva en cero; editar nombre/tipo conserva saldo y fecha. Contraparte: máximos 80/80/300/300 y referencia obligatoria.

version es la revisión global de almacenamiento: cambia con cualquier escritura. state.revision es financial_revision: sigue la revisión del motor y no aumenta solo por escribir formularios/borrador. Esto evita invalidar la revisión de un pago por su propio autoguardado, sin perder el control de escrituras concurrentes. working solo acepta forms y draft; no cambia ajustes, preferencias, saldos, cuotas o historial. Las preferencias usan saveSettings.

Cada id de comando tiene hash SHA-256 del sobre canónico completo, incluido expectedVersion, dentro del propietario. Mismo id/contenido devuelve el acuse previo sin repetir efecto y entrega el estado actual (no un snapshot viejo). Mismo id/contenido diferente: 409 IDEMPOTENCY_CONFLICT. Nuevo comando con versión vieja: 409 REVISION_CONFLICT. No se deduplican pagos por importe/fecha/nombre.

El proveedor autenticado mantiene borradores optimistas con autoguardado serializado, vuelca cambios pendientes antes de confirmar y espera el servidor para mostrar éxito financiero. Una respuesta de red perdida conserva el mismo sobre para reintentar. Conflictos bloquean nuevas escrituras hasta recargar/revisar; errores de infraestructura no abren datos de ejemplo. Una lectura de foco antigua no pisa una edición o respuesta nueva. El modo local solo existe en el arnés técnico explícito de pruebas.

API inicial /api/accounts se conserva compatible: GET {revision,accounts}; POST {id,expectedRevision,action:create_account|update_account,account:{id,name,kind}} hasta 8192 bytes. Usa la misma revisión global/propietario y actualiza la revisión financiera. La app conectada utiliza /api/finance.

401 sesión ausente; 403 origen/contexto; 409 conflicto; 413 tamaño; 415 contenido; 422 validación; 503 infraestructura. No se devuelven errores privados del driver. Respuestas private/no-store. La pérdida/revocación de sesión devuelve al acceso; el menú usa cierre real, navegación completa y aviso a otras pestañas. Validación personal completa y dos dispositivos pendientes de QA.

## Exportación y carga futura

GET /api/finance/export requiere la misma sesión y transacción de lectura coherente. Descarga JSON schemaVersion 1: formato remindme.export, fecha UTC, versión de almacenamiento, moneda/convención monetaria explícita, entidades propias y eventos de auditoría ordenados. Incluye registros originales/corregidos y sus enlaces; no solo totales. Excluye forms y draft. Sin credenciales, recibos internos ni datos de otros usuarios. Private/no-store, attachment con nombre fijo por fecha y nosniff. No existe importación automática de ese archivo.

La futura hoja personal se trata por separado: origen y autorización concretos, mapeo, fechas de corte, vista previa y conciliación antes de confirmar. No es requisito para usar la app vacía.

## Límites conservados

Ingreso/gasto histórico incluido en el último saldo real y pago con cuenta ya incluida/deuda pendiente mantienen enlace identificado y efecto monetario cero. Un pago activo ya registrado se consulta sin nueva aplicación. No se infieren coincidencias por fecha/importe ni se reconstruye un abono sin evidencia. Los casos ampliados se describen a continuación y en FASE-3.md. PWA/notificaciones y QA integral no se declaran terminados por estas pruebas SQL.


## Ampliación de conciliación · 2026-12-11

Migración 004 agrega referencias de destino y ajuste de destino en transferencias; 005 admite payment_note; 006 agrega linked_payment_id e índice único por propietario. Los datos originales no se reescriben. Transferencia guarda dos efectos independientes según cortes explícitos; cada lado conserva o actualiza su saldo, en una transacción.

recordPaymentNote exige importe/fecha y alreadyIncluded=true; conserva cuentas, compromisos y reservas. No calcula capital/intereses ni marca cuotas; guarda un antecedente separado de los totales aplicados. Aumenta versión de almacenamiento/auditoría sin aumentar revisión financiera. Se elimina únicamente el borrador de ese compromiso esperado; se rechaza si apareció otro distinto.

El último pago incluido puede corregirse manteniendo cuenta y corte. Cuenta absoluta intacta, aplicaciones sustituidas y original preservado. La asociación tardía reutiliza recordMovement expense con paymentId, importe íntegro y una única salida enlazada al pago vigente sin cuenta. Conserva sus aplicaciones. Su inclusión en un corte de cuenta usa la misma política de gasto histórico. Una segunda asociación o referencia ajena se rechaza.

El proveedor envía la identidad de la pestaña en todas sus consultas/escrituras. POST sin precondición o con otra identidad responde 401 antes de acceder a SQL; GET compara cuando se envía. Al recibir 401 se retiran estado y borradores anteriores y se bloquean envíos hasta entrar de nuevo. La sesión verificada sigue siendo la única fuente de propiedad. La prueba física completa de cambio/revocación permanece en QA final.

Estos párrafos actualizan el límite anterior: transferencias históricas, corrección del último pago incluido y asociación tardía tienen implementación.

## Comando de corrección por diferencias · 2026-12-11

correctPayment recibe intención {id, originalId, reason, parts:[{commitmentId, amountCents, mode:historical|confirmed|capital, interestCents, chargesCents}]} y expectedRevision financiera. Conserva el mismo sobre de revisión global, bloqueo por propietario, idempotencia, auditoría y transacción que los demás comandos. El navegador no envía saldos propuestos ni capital calculado. El servidor recalcula con el estado bloqueado.

Se marca únicamente el padre corregido y se añade un pago nuevo. Sus aplicaciones guardan breakdown y coverage por fecha; correction conserva rootPaymentId, settledOn y referencias opcionales al efecto de cuenta y corte conservado. capitalPreservedById identifica la verificación de deuda. La migración 007 añade FK del mismo propietario para esos enlaces; mantiene operaciones/aplicaciones inmutables y UPDATE limitado al estado. Diferencias firmadas se derivan de importes antes/después, sin introducir valores negativos en el mapper COP.

La revisión y el servidor reutilizan planPaymentCorrection. Las condiciones originales se usan exclusivamente para calcular ese pago; la cuenta y deuda se compensan sobre el estado actual. Se conservan cortes reales, aplicaciones posteriores y reservas según FASE-3.md. La corrección por snapshot rechaza estos nuevos registros incluso cuando son el último movimiento: su before histórico nunca debe restaurarse como estado actual.
