# Fase 3 · Modelo y contratos en preparación

Inicio: 2026-12-08. Contrato actualizado el 2026-12-11: núcleo SQL/API, conciliaciones y correcciones por diferencias. La compensación autorizada conserva movimientos posteriores y saldos verificados; alcance en [CORRECCIONES.md](../validacion/fase-4/CORRECCIONES.md). No sustituye el QA físico final.

## Límite y convenciones

Cada cuenta, compromiso, tipo, contraparte, cuota, operación, aplicación, ajuste, reserva y preferencia de aviso pertenecerá a un usuario. En servidor, el usuario se obtendrá de la sesión; nunca se confiará en un ownerId recibido del navegador. Las referencias entre entidades deberán pertenecer al mismo usuario. El checkpoint local original no tenía autenticación. Google y el núcleo SQL ya están integrados; tablas, comandos y límites actuales en CONTRATO-SERVIDOR.md y SQL-2.md.

Moneda inicial COP. El demo conserva centavos enteros seguros con los límites vigentes de finance-validation. SQL/HTTP se concretan en el contrato de servidor: texto decimal exacto y dominio NUMERIC con chequeo de escala/límite, en lugar de NUMERIC(14,2), para rechazar fracciones de centavo sin redondearlas. El mapper de centavos está implementado y probado; los contratos de operaciones financieras adicionales siguen pendientes. Las fechas financieras son YYYY-MM-DD en America/Bogota; la fecha de registro/auditoría será un instante UTC separado. Una fecha financiera no prueba a qué hora un movimiento entró en el saldo.

## Relaciones y transacciones previstas

| Entidad | Relación/regla |
| --- | --- |
| Cuenta | Propietario, moneda, saldo registrado y revisión. |
| Compromiso | Propietario, tipo configurable opcional, reglas de aplicación y condiciones por fecha. |
| Cuota | Pertenece al compromiso; el pago puede cubrirla parcial o anticipadamente. |
| Operación | Ingreso, gasto, transferencia, desembolso o pago; clave de idempotencia dentro del usuario. |
| Aplicación | Distribución de un pago por compromiso, con desglose histórico. No vuelve a descontar la cuenta. |
| Ajuste de saldo | Importe absoluto de una cuenta a fecha de corte, separado de ingreso/gasto. |
| Inclusión histórica | Relaciona una operación con el ajuste que ya contenía su efecto en la cuenta. |
| Reserva | Separa disponible, sin pagar cuotas ni generar otro gasto. |
| Aviso | Deriva de estado confirmado, sin interpretar borradores como pagos. |

La confirmación del núcleo es transaccional: propietario y revisión verificados, hash de idempotencia por comando, efectos/operación/aplicaciones/auditoría/recibo atómicos. Mismo id con otro contenido se rechaza y un reintento idéntico no repite efecto. Implementación y evidencia SQL en CONTRATO-SERVIDOR.md y SQL-2.md. Los límites históricos abiertos que siguen abajo se conservan.

Las correcciones conservan el original, enlazan su sustituto y excluyen el efecto sustituido de los totales. El demo solo sustituye directamente pagos sin cambios posteriores. El diseño de contrapartidas cuando existan movimientos posteriores sigue pendiente.

## Caso implementado: movimiento histórico incluido en un saldo real

Comando local extendido de MoneyOperation: includedInAdjustmentId opcional. Solo se admite para income/expense. La cuenta es obligatoria y se busca por id, nunca por el nombre de pantalla. El usuario debe confirmar explícitamente que el movimiento ya estaba incluido: no se deduce por importe ni por una fecha coincidente.

Para una inclusión nueva, el ajuste debe ser el último ajuste de saldo de esa cuenta, identificado con balanceScope=account. La fecha del movimiento debe ser igual o anterior al ajuste. La fecha del ajuste actual es la fecha local en que se guardó el saldo real. No se habilitan ajustes antiguos sin identificación de cuenta, porque no se puede inferir su asociación con seguridad.

Resultado: registrar el importe íntegro en su categoría y enlazar el ajuste; efecto monetario adicional cero, sin diferencia nueva, sin cambiar saldos, reservas, cuotas o compromisos. El saldo del ajuste no limita la suma de movimientos históricos: un saldo absoluto no revela ingresos/gastos brutos. Registrar movimientos nuevos sin enlace conserva el comportamiento anterior.

Ejemplo: actualizar saldo real a $1.400.000; registrar después un gasto anterior de $100.000 que ya estaba contenido. El gasto aparece en el historial, el saldo sigue en $1.400.000. Un gasto posterior de $50.000 sí deja $1.350.000. Reintentar el mismo id no agrega otro registro. Un enlace a otra cuenta, a un ajuste de capital de deuda, a una fecha posterior o a un ajuste reemplazado se rechaza sin escrituras parciales.

Los enlaces ya confirmados siguen siendo válidos cuando se guarda otro saldo real: son evidencia histórica y no se trasladan al ajuste nuevo. Un movimiento no incluido no se convierte retroactivamente en incluido. Ingresos y gastos históricos siguen contando en su categoría; el ajuste no se convierte en ingreso/gasto ni se suma a esos totales.

## Pendientes explícitos

- Compensación de correcciones con movimientos financieros posteriores, preservando historial y condiciones de los otros pagos.
- Reconstruir cuotas/desgloses antiguos solo con evidencia identificada; el antecedente informativo no lo hace.
- Validación física con dos usuarios/dispositivos, cierre/revocación y comportamiento integrado: QA final.

### Contrato de transferencia histórica por cuenta

Cada lado se confirma independientemente: origen ya incluido conserva su saldo; origen pendiente descuenta el importe íntegro, sin permitir saldo negativo ni truncarlo a cero. Destino ya incluido conserva su saldo; destino pendiente suma el importe íntegro. Una transferencia sigue siendo una sola operación, nunca un ingreso/gasto duplicado. Cada inclusión necesita el último ajuste identificable de esa cuenta, de fecha igual o posterior al movimiento; no se deduce por importe/fecha. La revisión muestra ambos saldos antes de confirmar. Un lado inválido revierte toda la operación.

El historial nuevo conserva ids de ambas cuentas, saldos antes/después y enlaces de ajustes por lado. No se reconstruyen ids ausentes de transferencias antiguas comparando nombres. Los enlaces confirmados preservan su ajuste original aunque se concilie otro saldo después. SQL valida referencias del mismo propietario. El reintento del mismo comando no reaplica ningún lado.


## Checkpoint 2: cuenta incluida, compromiso pendiente y consulta de pagos registrados

Se separan dos efectos: descuento de la cuenta y aplicación al compromiso. Draft admite includedInAdjustmentId opcional, con la misma política de cuenta del checkpoint 1. El enlace debe apuntar al último ajuste identificable de esa cuenta y la fecha debe ser igual o anterior; se confirma explícitamente que el pago ya estaba en el saldo de la cuenta. El usuario debe usar este registro solo para cuotas/capital que siguen pendientes en Remindme.

En ese caso, la cuenta no se descuenta ni genera una diferencia artificial; el compromiso sí recibe las aplicaciones normales exactamente una vez. Capital, intereses, cuotas y reservas usan las reglas vigentes del pago, con su desglose histórico. El importe no se convierte además en un gasto independiente. Repartir entre varios compromisos conserva una operación y un enlace de cuenta para el total. Los pagos normales y «sin afectar saldos» conservan su comportamiento anterior; «sin afectar saldos» no sirve como evidencia de un ajuste identificado.

El historial del pago conserva el enlace y la instantánea original. La restauración exige origen coincidente y saldo antes=después. El reintento por el mismo id no reaplica nada. El último pago incluido sin movimientos posteriores conserva su corrección directa compatible. Con movimientos posteriores o intereses se usa la compensación descrita abajo; nunca se restaura aquel snapshot global sobre el presente. Cambiar de cuenta, fecha o compromisos no forma parte de la corrección de importe.

Cuando el pago ya existe como registro activo con aplicaciones identificadas por id de compromiso, el flujo permite consultarlo. Es una lectura: no confirma un pago nuevo, no descuenta dinero, no vuelve a reducir deuda/cuotas ni modifica reservas. Los candidatos no se deducen por nombre, fecha o importe. Si el original se registró sin afectar cuentas, la consulta no inventa después una salida monetaria; esa conciliación queda pendiente.

Si la deuda ya contiene el abono pero no hay registro, se puede guardar payment_note como antecedente informativo, previa confirmación explícita de que los saldos actuales ya lo reflejan. No cambia cuentas, capital, cuotas o reservas ni inventa capital/intereses; el importe queda separado de los totales aplicados con desglose. No aumenta la revisión financiera por ser informativo, pero sí la versión de almacenamiento y la auditoría. No equivale a reconstruir qué cuotas cubrió el pago; esa información no se deduce del saldo. Si falta la salida de una cuenta, se registra por separado como gasto; no se ejecuta desde este antecedente.

Matriz local:

| Evidencia | Cuenta | Compromiso |
| --- | --- | --- |
| Registro normal nuevo | Descuento normal o elección sin saldo | Aplicación normal |
| Último saldo real ya contiene el pago y el compromiso sigue pendiente | Sin segundo descuento, enlace auditable | Aplicación normal una vez |
| Pago activo ya registrado | Consulta del origen registrado, sin nuevos efectos | Consulta sin nueva aplicación |
| Pago anterior ya contenido en los saldos, sin desglose identificable | Se conservan; confirmación explícita | Antecedente informativo sin aplicar a deuda/cuotas |

No se detectan duplicados nuevos por coincidencia de fecha/importe: dos pagos distintos pueden compartirlos. La consulta explícita evita duplicar un registro conocido; la idempotencia con payload diferente ya se rechaza en el servidor; la asociación posterior ya utiliza una salida enlazada independiente al importe íntegro, sin repetir el abono.


## Asociación tardía de cuenta · 2026-12-11

Un pago vigente registrado con accountId=none puede enlazar una única salida expense por su importe íntegro. La cuenta, categoría, fecha y eventual inclusión en el último saldo real se revisan con MovementForm y recordMovement. No se modifica el pago original ni se aplican otra vez sus cuotas/capital. La nueva salida conserva linkedPaymentId, FK del mismo propietario e índice único; dominio y SQL impiden asociarla dos veces. La inclusión confirmada conserva el saldo; sin inclusión descuenta con las reglas vigentes de saldo insuficiente. No se infieren coincidencias por importe ni nombre. La corrección posterior identifica esa salida dentro de la cadena original/correcciones y compensa solo la diferencia; no crea otra salida ni reaplica la deuda.

## Corrección por diferencias · 2026-12-11

El usuario indica el importe real por compromiso. Capital automático = total menos intereses y cargos. La estimación usa el capital, las tasas mensuales/anuales y la fecha guardados antes del pago raíz; no las condiciones actuales. Si existía un desglose informado se conserva por defecto, con capital derivado del nuevo total. Un modal compartido permite indicar intereses/cargos del banco o volver a la estimación histórica. Un abono extraordinario conserva su modalidad. Estimado, informado y desconocido son estados visibles diferentes.

Se sustituye lógicamente solo el pago seleccionado: original marcado corregido, nuevo registro enlazado a padre y raíz, fecha original y fecha de corrección separadas. Aplicaciones y cálculos de pagos posteriores permanecen intactos; sus estimaciones no se convierten en datos confirmados. No se reescribe el historial.

Cuenta sin corte posterior: aplicar al saldo actual la diferencia entre débitos efectivamente representados por ambos importes. El débito está limitado por el saldo anterior del efecto original, para no cobrar faltantes antiguos a ingresos posteriores. Si hubo verificación absoluta posterior o el pago estaba incluido en un corte, conservar el saldo actual completo, incluidos movimientos después del corte. No restablecer el valor del corte. Una diferencia que dejaría saldo negativo exige verificar el saldo, sin ajuste silencioso.

Deuda sin verificación posterior: compensar el capital aplicado anterior y el nuevo sobre el capital actual. Con verificación posterior, conservar el capital actual. Cambiar solo la tasa no equivale a verificar capital; los ajustes antiguos sin tipo se conservan prudentemente. Cuotas: restituir únicamente la cobertura del pago corregido y aplicar el importe nuevo sobre las cuotas actuales, conservando las coberturas posteriores. Nuevos pagos guardan cobertura exacta; registros anteriores la reconstruyen desde sus condiciones guardadas. Reservas actuales y condiciones/fecha de cálculo actuales no se restauran desde snapshots.

Intereses estimados pendientes: trasladar solo la diferencia del pendiente propio de un pago estimado; no recalcular pagos posteriores. Una compensación que produciría un crédito de intereses o capital negativo pide verificar el saldo real. Un desglose informado no inventa intereses adicionales por diferir de una estimación. Pago sin tasa mantiene capital provisional e intereses desconocidos. La revisión presenta los importes antes/después y las verificaciones que se conservarán antes de confirmar.

## Límite de la entrega

La compensación de importe está implementada con revisión e idempotencia SQL. Cambios de fecha, cuenta o compromisos, créditos resultantes incompatibles con el estado actual y reconstrucción sin condiciones históricas suficientes conservan bloqueos explícitos. Las verificaciones físicas de dos cuentas/dispositivos y revocación/cierre siguen en QA final, sin marcar aceptación por pruebas técnicas.
