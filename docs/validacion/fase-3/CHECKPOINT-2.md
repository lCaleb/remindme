# Checkpoint 2 · Pagos históricos sin repetir efectos

Fecha: 2026-12-08. Entregable local con datos ficticios; no cierra fase 3 ni atribuye aceptación del usuario.

## Casos implementados y límite de negocio

1. Cuenta ya incluida, compromiso pendiente: enlazar explícitamente el pago al último ajuste de saldo real de esa cuenta. No descontar otra vez de la cuenta ni crear faltante. Aplicar una vez a cuotas/capital pendientes, con el desglose y liberación de reservas habituales. Repartos conservan una operación y un enlace para el total.
2. Pago ya registrado: elegir un pago activo con aplicaciones identificadas por id de compromiso y consultarlo. No crear otro registro ni aplicar otra vez dinero, cuotas, capital o reservas. Se conserva cualquier borrador anterior. No se infieren duplicados por fecha/importe.
3. Deuda ya incluida sin pago identificable: abrir explicación sin botón de confirmar. Un saldo de capital no indica qué cuotas se cubrieron ni la distribución de capital/intereses. La decisión de conciliación queda abierta; no se inventa una aplicación.

La cuenta ya incluida no implica que el compromiso también lo esté. La opción explica que se aplica únicamente a lo pendiente. Un pago original registrado sin afectar cuentas se puede consultar, pero no se le inventa una salida monetaria posterior. Esa asociación, las transferencias históricas y las correcciones separadas de cuenta/compromiso permanecen pendientes.

## Implementación y archivos

- src/lib/balance-reconciliation.ts: extrae la comprobación del corte de cuenta para compartirla entre movimiento y pago; conserva la restricción de ingresos/gastos del comando anterior.
- src/lib/demo-finance.ts: enlace opcional en Draft; valida corte/cuenta/fecha; confirma pago sin segundo descuento y guarda evidencia en Record/originalDraft. Conserva cálculos existentes del compromiso, reintentos por id y validaciones de fecha de intereses. Restaura enlaces históricos confirmados aunque después exista otro corte. Bloquea correcciones directas de pagos incluidos para no deshacer un saldo absoluto con una reversión inapropiada.
- Nuevo src/components/finance/historical-payment-options.tsx: bloque plegado, declaración de inclusión, selección de registros existentes y acceso al caso sin evidencia suficiente.
- src/components/finance/payment-flow.tsx: revisión coherente del saldo sin segundo descuento; vistas de consulta e incertidumbre sin confirmación. Fecha, origen, importe o reparto modificados reinician la declaración de inclusión.
- src/components/finance/history-list.tsx: explica la limitación de corrección de estos pagos y no ofrece una reversión automática.
- Nuevo tests/historical-payment.spec.ts; docs/modelo/FASE-3.md, ROADMAP.md, CONTEXTO.md y este reporte.

Inicio, tema, tipos configurables y cambios anteriores conservados. Sin dependencias nuevas, migraciones, servicios externos, importación real, stage, commit, push, publicación o despliegue.

## Evidencia

La primera ejecución enfocada pasó los cinco casos nuevos. Al ampliar la prueba para cambiar fecha/origen se detectó que el bloque se cerraba al reiniciar la declaración. Se separó el estado abierto/cerrado del indicador financiero, conservando la declaración desmarcada pero visible. La validación final de esa corrección se registra en el roadmap.

Validación final sobre la compilación corregida: **137 pruebas correctas en una ejecución completa**, npm run lint, npm run build y npm run typecheck correctos. Los cinco casos nuevos cubren capital/intereses con cuenta incluida, reparto con saldo cero, idempotencia por id, restauración tras otro corte, vínculos incompatibles, corrección bloqueada, y UI a 390/1440 px. El recorrido de UI parte de Inicio/Mi dinero, pasa por Compromisos/Registrar pago y comprueba tanto la incertidumbre sin confirmación como la consulta sin escrituras. Cambiar fecha/origen reinicia el enlace, manteniendo el bloque visible. Axe A/AA sin infracciones en revisión; consulta sin overflow y con estado almacenado idéntico al confirmado.

git diff --check sin errores y revisión explícita de mojibake sin hallazgos. No se atribuyen pruebas físicas de iPhone ni garantías de backend a estos resultados.

El recorrido por el puente público existente se ejecutó en contexto aislado con móvil táctil oscuro emulado: Inicio → Mi dinero → actualizar saldo → Compromisos → Tarjeta bancaria → Registrar pago. Cuenta ficticia en $1.400.000; pago de $304.000 con capital $220.000, intereses $74.000 y cargos $10.000. Después de confirmar, cuenta 140000000 centavos y capital pendiente 357823900 centavos. Dos registros (ajuste y pago), enlace correcto y consulta posterior con todo el estado almacenado idéntico. HTTP 200, sin overflow. El cambio de fecha desmarca la inclusión manteniendo el bloque visible.

Servidor existente actualizado en localhost:3002 y túnel conservado. No se generaron capturas exitosas; las de fallo automático permanecen ignoradas.

## Qué falta comprobar y decidir

- iPhone físico y aceptación visual del usuario; las pruebas descritas son emuladas.
- Autenticación/propiedad real, persistencia, transacciones, idempotencia con payload distinto y concurrencia de servidor. No hay backend conectado.
- Cómo identificar cuotas y desglose de un pago que ya está en un saldo de deuda, pero no tiene registro. La opción de incertidumbre no ejecuta ese caso.
- Asociar después una cuenta a un pago registrado sin salida y corregir pagos incluidos sin deshacer un saldo absoluto.
- Insertar pagos anteriores a un cálculo de intereses ya avanzado requiere otra política cronológica; se conservan las protecciones actuales, sin reconstrucción automática del pasado.

El próximo paso es cerrar la evidencia y las aplicaciones exigidas para la deuda ya incluida sin registro, manteniendo separada la conciliación de transferencias entre cuentas. No se recomienda iniciar migraciones con estos contratos aún abiertos.
