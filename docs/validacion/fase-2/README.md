# Fase 2 · Primer bloque

Este documento conserva la evidencia histórica de la primera entrega parcial. La fase 2 se amplió posteriormente: consultar [cierre de fase 2](CIERRE.md) para el alcance y la verificación actuales. Los pendientes enumerados al final describen aquel primer bloque, no el estado actual.

Fecha: 2026-12-04. Estado: implementado localmente, pendiente de revisión del usuario. No cierra toda la fase 2.

## Recorrido disponible

- Inicio con saldos ficticios, compromisos fijados y próximas cuotas.
- Navegación real a Compromisos, detalle, cuotas e historial, Mi dinero y registro de pago.
- Pago individual: importe menor, exacto o adelanto; revisión antes de confirmar; aplicación a cuotas antiguas y futuras.
- Banco: desglose editable que debe sumar el pago, desglose pendiente sin reducción inventada de capital, o abono extraordinario confirmado que no cubre cuotas.
- Cuenta, efectivo o sin descuento. Saldo insuficiente exige actualizarlo o aceptar dejarlo en cero; conserva el pago completo y la diferencia por conciliar.
- Ajuste de saldo real como total, separado de ingresos/gastos; no descuenta diferencias anteriores.
- Borrador local recuperable, fechado y sin efecto financiero. Se revisa nuevamente antes de confirmar; el registro individual tiene identificador para evitar duplicar reintentos.

## Comprobación

Lint, tipos y compilación de producción correctos. Suite completa de 34 pruebas correcta antes del ajuste final de presentación de próximas cuotas: 26 del sistema visual y 8 nuevas de reglas/recorrido. Las pruebas nuevas recorren móvil de 390 px y escritorio de 1440 px, recarga del borrador, abono con anticipo, historial, saldo insuficiente y ajuste. Axe sin infracciones detectadas en las vistas finales de Mi dinero de esos dos recorridos; no equivale a una auditoría completa de todas las pantallas.

Revisión visual puntual del Inicio en oscuro a 390 y 1440 px mediante imágenes locales en una carpeta ignorada. Las pruebas exitosas no generan capturas automáticamente. No se añaden capturas a Git.

Después de ajustar Inicio para reutilizar `DueItem` y mostrar la próxima cuota, lint y build volvieron a pasar, y las 8 pruebas de finanzas terminaron correctamente sobre esa compilación. El caso de cadena verifica también un pago menor que la cuota. No se atribuye una segunda ejecución de las 26 pruebas anteriores a ese ajuste final.

La primera ejecución de tipos encontró referencias generadas de Next a la antigua página raíz; la compilación regeneró las rutas y la comprobación posterior pasó. La primera prueba de borrador recargaba antes de completar la navegación a Inicio; se agregó una espera de URL, sin cambiar las reglas de borrador.

## Límites y siguiente bloque

Los datos ficticios viven en `localStorage` (`remindme.demo.v1`) de este origen y navegador. Localhost y el túnel tienen almacenamientos distintos. No hay sincronización entre dispositivos, respaldo, autenticación, servicios bancarios, notificaciones ni persistencia SQL. El almacenamiento local se valida al leerlo y un fallo no sobrescribe silenciosamente el registro guardado. La relectura y revisión de versión protegen el recorrido habitual de pestañas; no sustituyen transacciones de servidor.

Siguen pendientes crear/editar compromisos, calendario, tipos personalizados y ahorro/cadena con desembolso, pagos repartidos, ingresos/gastos/transferencias/categorías, reservas, correcciones auditables, contrapartes y ajustes de avisos. No hay botones que simulen estas funciones como completadas.

Revisión manual recomendada: Inicio → Registrar un pago → Cadena grande → cambiar importe/origen → Revisar → Confirmar → Mi dinero. Repetir con efectivo insuficiente, sin descuento y cuota bancaria. Salir antes de confirmar y recargar para retomar el borrador. Verificar en iPhone físico; las pruebas realizadas son emuladas.
