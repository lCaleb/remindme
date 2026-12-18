# Checkpoint 1 · Conciliación histórica parcial

Fecha: 2026-12-08. No cierra fase 2 por aceptación del usuario ni el modelo completo de fase 3.

## Entregable

Primer contrato y caso de dominio del roadmap: registrar ingresos/gastos antiguos que el usuario confirma ya contenidos en un saldo real de cuenta, sin aplicar otra vez su efecto monetario. La propuesta de modelo, propiedad, precisión, fechas y contratos pendientes está en [FASE-3.md](../../modelo/FASE-3.md).

Se reutilizan adjustBalance, recordMovement, MoneyInput, Notice y el recorrido existente de Mi dinero. La opción se presenta plegada únicamente si existe un ajuste compatible de esa cuenta y fecha. La inclusión siempre requiere una selección explícita; nunca se deduce por coincidencia de fecha o importe.

Los ajustes nuevos de cuenta guardan accountId y balanceScope. Los históricos enlazan includedInAdjustmentId, mantienen importe/categoría, saldo antes=después y diferencia cero. Se valida el último corte al registrar, pero enlaces históricos confirmados conservan su corte original cuando luego se registra otro. Se rechazan enlaces a otra cuenta, ajuste reemplazado, fecha incompatible, pagos y transferencias. Los ajustes anteriores sin identificación no se reasocian por nombre. Los movimientos sin enlace conservan el cálculo previo.

## Archivos de este checkpoint

- Nuevos: src/lib/balance-reconciliation.ts, tests/balance-reconciliation.spec.ts, docs/modelo/FASE-3.md y este reporte.
- Modificados: src/lib/demo-finance.ts (identificación de ajustes y restauración validada), src/lib/demo-operations.ts (registro sin segundo efecto), src/components/finance/movement-form.tsx (opción plegada, revisión y confirmación), ROADMAP.md y CONTEXTO.md.
- Inicio, tema, navegación y demás pantallas no se modificaron. Se preservaron los cambios previos sin stage, commit o push.

## Evidencia actual

- npm run lint: correcto.
- npm run build: correcto, incluida comprobación de tipos.
- npm run typecheck: correcto después de terminar las pruebas nuevas.
- Suite completa: **132 pruebas correctas en una ejecución**; seis nuevas (cuatro de dominio y dos de navegador a 390/1440 px).
- Dominio: ingreso/gasto incluidos sin segundo efecto, movimiento posterior normal, reintento por id sin duplicar, saldo pequeño sin diferencia artificial, fecha igual sin inclusión implícita, rechazo de referencias inválidas, restauración después de otro corte y rechazo de datos corruptos.
- UI: entrar desde Inicio → Mi dinero → actualizar saldo real → Registrar salida → confirmar inclusión → revisar → confirmar → volver y recargar. Saldo ficticio $1.400.000, gasto anterior $100.000, saldo final $1.400.000. Axe A/AA sin infracciones en la revisión y sin overflow horizontal tras recargar.
- La primera ejecución enfocada encontró una espera de navegación ausente en la prueba al recargar inmediatamente después de Volver. Se añadió la espera explícita de URL; no requirió modificar el comportamiento de la app. La suite completa posterior pasó.
- Puente público existente: HTTP 200; recorrido anterior comprobado con móvil táctil oscuro emulado. Dos registros (ajuste y gasto), enlace correcto, saldo 140000000 centavos tras recarga, sin overflow. Prueba aislada con datos ficticios; no se modificó el almacenamiento del navegador del usuario.
- Servidor existente actualizado en localhost:3002, túnel conservado. Sin nuevos servicios, publicación, despliegue ni cambios de privacidad.
- git diff --check sin errores y revisión explícita de mojibake sin hallazgos. No se generaron capturas exitosas; las capturas automáticas de fallo permanecen ignoradas.

## Límites y siguiente paso

No se verificaron iPhone físico, propietario real, aislamiento entre usuarios, transacciones de servidor ni persistencia en base de datos. Auth/Neon, migraciones e importaciones no se configuraron. La fase 2 conserva pendiente la revisión humana, y los flujos completos con backend siguen aplazados según el acuerdo.

La conciliación de pagos históricos y transferencias requiere un contrato distinto que separe el efecto en cuentas de las aplicaciones a deudas/cuotas. Tampoco se declara resuelta la idempotencia de servidor con un mismo id y contenido diferente ni la corrección de una inclusión histórica. El siguiente entregable es definir ese contrato de pagos históricos y comprobar un caso de aplicación a compromiso sin doble descuento, antes de conectar servicios externos.
