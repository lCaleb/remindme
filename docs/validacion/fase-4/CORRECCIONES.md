# Correcciones de importe con movimientos posteriores

Fecha: 2026-12-11. Alcance autorizado: capital automático, condiciones históricas, estimaciones explícitas y conservación de pagos posteriores/saldos reales. Sin importaciones, semillas, commit, push ni publicación.

## Resultado

Desde el historial, «Corregir este pago» abre `/pagos/corregir` para pagos con intereses, con movimientos posteriores o ya compensados. Se indica el total real; no hay un input de capital. Se conserva el desglose informado si existía. La alternativa automática usa las tasas mensuales/anuales y condiciones originales; el modal compartido permite informar intereses/cargos del banco. Revisión antes de confirmar con capital, intereses, cuotas y saldos antes/después.

`planPaymentCorrection` calcula los efectos y `correctPayment` registra la intención para el servidor. Conserva las operaciones posteriores byte a byte en el dominio y en SQL; solo cambia el estado del original y añade el sustituto. No restaura el snapshot global. Repite únicamente la aplicación corregida a cuotas usando su cobertura exacta. Los casos antiguos sin cobertura usan sus condiciones guardadas. Se conservan reservas y tasa/fecha de cálculo actuales.

Cuenta: diferencia de débito sobre saldo actual, limitada al saldo representado originalmente. Faltantes antiguos no se cobran de ingresos nuevos. Con corte absoluto o inclusión previa, se conserva el saldo actual, incluidos egresos posteriores al corte. Deuda: diferencia de capital sobre el pendiente actual, excepto si ya hubo una verificación de capital posterior. Los ajustes nuevos distinguen tasa/capital; ante un ajuste antiguo sin tipo se conserva prudentemente el capital. El vínculo al ajuste se muestra en la revisión y persiste.

Intereses posteriores no se recalculan. El pendiente estimado propio de la cuota corregida se compensa por diferencia cuando era estimado; no se inventa interés adicional porque el banco informe un importe diferente. Un resultado incompatible con el capital actual o que requiera un crédito de intereses pide verificar el saldo real. Sin tasa, se identifica capital provisional e interés desconocido.

Migración aditiva 007 aplicada en Remindme/development: FK de mismo propietario para pago raíz, efecto de cuenta, corte y capital conservado. No modifica filas existentes ni amplía permisos del runtime. Conserva idempotencia, revisión, bloqueo por propietario, auditoría y transacción única. SQL nunca recibe un capital o saldo propuesto por el navegador.

## Evidencia técnica

- `npm run build`, `npm run lint`, `npm run typecheck`: correctos.
- `npm run db:migrate`: 001–006 sin cambios; 007 aplicada. `db:check`: TLS verificado, base remindme, comprobación READ ONLY, 14 tablas financieras.
- `npm run test:db`: **19/19**, incluyendo corrección histórica con corte, pago posterior intacto, corrección sucesiva y recibo idempotente. Todos los datos SQL dentro de transacciones de prueba con ROLLBACK.
- Regresión enfocada: **46/46** (`payment-correction`, `commitment-interest`, `payment-account-link`, `historical-payment`, `payment-note`, `finance`). Incluye 15 casos del nuevo archivo: condiciones históricas/anuales, desglose informado, cortes de cuenta/deuda, correcciones sucesivas, faltantes, salida asociada, cuotas posteriores, tasa desconocida, ahorro, reparto, abono extraordinario, intereses pendientes y entradas inválidas. Navegador 390/1440 desde historial a total/modal/revisión/confirmación, recarga, sin desbordamiento ni infracciones Axe.
- Conteo READ ONLY después de SQL: **0 cuentas, 0 compromisos, 0 operaciones y 0 workspaces de prueba**. La app sigue virgen.
- `npm run test:auth`: **10/10**, incluyendo protección de `/pagos/corregir` sin sesión y con cookie inventada, API, acceso Google y límites de origen/regreso.
- App reiniciada con el build actual en 3002; puente conservado. Ruta nueva sin sesión devuelve 307 al acceso; API por puente sin sesión devuelve 401. Navegador del chat permanece en acceso Google; no se forzó un inicio de sesión ni se crearon datos en una cuenta real.
- Revisión explícita de UTF-8/mojibake sobre los archivos modificados: sin cadenas corruptas.

La primera ejecución enfocada detectó fixtures de movimientos sin categoría; se corrigieron. Otro intento coincidió con la suite SQL, cuyo directorio de resultados compartido retiró el storageState del navegador: cuatro pruebas no iniciaron. La ejecución final secuencial de 46 casos es la evidencia válida; no se cambió la infraestructura del producto para ocultar esos fallos.

## Archivos

- Dominio: `payment-correction.ts`, `demo-finance.ts` (cobertura/validación y bloqueo del snapshot para compensaciones), `demo-operations.ts` (tipo de ajuste).
- Servidor: `finance-commands.ts`; SQL: `007_payment_correction.sql`.
- UI: `payment-correction-form.tsx`, `history-list.tsx`, ruta `pagos/corregir/page.tsx`; reutilizados Modal, Summary, MoneyInput, BackControl y hooks existentes.
- Pruebas: `payment-correction.spec.ts`, `server-finance.spec.ts`, protección de la ruta en `auth.spec.ts`. Contrato y roadmap actualizados.

## Límites y siguiente paso

No se afirma QA real de iPhone, dos dispositivos, revocación de Google ni comportamiento con datos personales. No se cambian fecha, cuenta o destinos del pago desde este corrector. Sin condiciones históricas suficientes, con cuotas eliminadas o una compensación incompatible, se bloquea y explica la verificación necesaria; no se inventa una liquidación bancaria ni un crédito.

Queda la comprobación integrada de sesión/persistencia del roadmap; PWA/notificaciones siguen como último desarrollo y QA completo después. No se marca aceptación visual del usuario ni cierre global de las fases por estas pruebas.
