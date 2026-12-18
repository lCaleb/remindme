# Sesión y persistencia: verificación técnica

Fecha: 2026-12-11. Solicitado continuar las verificaciones del roadmap, dejando el QA completo para el final. No se iniciaron PWA/notificaciones ni se importaron datos personales.

## Hallazgos y corrección

1. `SessionBoundary` comprobaba foco/regreso en segundo plano, dejando visible el contenido anterior hasta recibir respuesta. Un evento mientras había una consulta en vuelo podía perderse y aceptar aquella respuesta. Se extrae el ciclo existente a `watchSession`: oculta al salir/volver, invalida respuestas anteriores al evento, agrupa consultas y vuelve a comprobar cuando corresponde. Un fallo mantiene ocultos los datos; no se interpreta como sesión válida. La comprobación periódica sigue en segundo plano para no interrumpir cada minuto la escritura. Consulta de sesión sin caché y con límite de 15 segundos.
2. El proveedor limpiaba al recibir 401, pero un POST ya en curso podía devolver sus datos después de limpiar. Ahora el cierre es terminal para esa instancia: limpia memoria/borradores pendientes y descarta respuestas tardías, incluso entre cabeceras y cuerpo JSON. Se escucha el cierre en la propia pestaña y la señal de otras pestañas. Un 401 en una lectura solapada también cierra aunque haya cambiado la revisión desde su inicio. La identidad enviada sigue siendo precondición, nunca fuente de propiedad.
3. Los modales/desplegables usan portales fuera del wrapper: ocultar solo el contenido principal no basta. `SessionVisibility` coordina los controles existentes; Modal retira su diálogo y Select cierra su capa mientras no está verificada. El proveedor permanece montado para conservar entradas durante una comprobación normal; al terminar realmente la sesión se retiran de memoria. La limpieza no borra pagos ni borradores ya guardados en SQL.

Los POST financieros tienen timeout de 15 segundos, conservan el sobre idempotente ante respuesta perdida y requieren reintento explícito. No se afirma que cancelar la espera cancele una transacción ya recibida por el servidor. El siguiente reintento idéntico recupera el recibo sin reaplicar sus efectos.

## Evidencia de esta ronda

- Build, typecheck y lint correctos. Un hallazgo de lint en el test del modal se corrigió usando JSX; se repitieron sus nueve casos y typecheck/lint, correctos.
- **51/51**: `server-store`, `session-monitor`, `finance-http`, `context-help`, `select-touch`, `payment-correction`. Incluyen cierre durante POST/autoguardado, cuerpo tardío, lectura 401 solapada, bloqueo de envíos posteriores, retorno de caché simulado, cambio/revocación de identidad simulados, fallo y recuperación, retirada de listeners y contenido del modal no verificado. Regresión de Modal/Select y flujos relacionados a 390/1440 con accesibilidad y desplazamiento.
- **10/10 Auth/API**: sesión ausente/inventada, orígenes/regresos, protección de rutas, acceso y comienzo de OAuth, manejo de fallo. No se completó un acceso Google nuevo ni se revocó una sesión personal.
- **1/1 SQL nuevo**: pago con cuenta, cuotas y reserva; después de aplicar se provoca un fallo SQL. ROLLBACK conserva el estado anterior completo, revisión, auditoría y recibos. Ejecución dentro de transacción exterior aislada y finalmente revertida. Los 19 casos SQL del checkpoint anterior siguen siendo evidencia previa, no una ejecución nueva de 20 casos.
- Revisión explícita de texto/encoding sin mojibake.

## Reinicio real, sin escribir datos ficticios

Se compararon en READ ONLY los conteos y huellas ordenadas de `accounts`, `commitments`, `operations`, `workspaces` y `working_state`, mediante conexiones nuevas antes y después de detener/reiniciar Next en 3002. Todos coincidieron. Estado actual: **0 cuentas, 0 compromisos, 0 operaciones, 1 workspace y 0 working_state**. No quedó información de las transacciones SQL de prueba.

Localhost y puente después del reinicio: acceso Google 200; `/api/finance` sin sesión 401 con `private, no-store`. El acceso también incluye `no-store`. El servidor queda activo en localhost:3002 y el puente existente continúa: https://ejemplo.trycloudflare.com.

La prueba de recreación del proveedor usa un servidor simulado con el motor real y demuestra que no depende de localStorage. La comprobación SQL real verifica lectura/transacción/rollback. El reinicio real confirma conservación del estado existente, que ahora está vacío: **no equivale a demostrar registros confirmados sobreviviendo entre dos dispositivos reales**.

## Archivos y límites

- Sesión: `session-policy.ts`, nuevo `session-monitor.ts`, `session-boundary.tsx`, `session-controls.tsx` y nuevo `session-visibility.ts`.
- Proveedor: `server-store.ts`; controles ligados al mismo flujo: `modal.tsx`, `select-field.tsx`.
- Pruebas: `session-monitor.spec.tsx`, `server-store.spec.ts`, caso nuevo en `server-finance.spec.ts`.
- Roadmap separado en verificaciones técnicas realizadas y aceptación real pendiente. No se alteraron Inicio, cálculos financieros, esquema, credenciales, servicios externos ni permisos.

Pendiente para fase 7: dos sesiones Google reales y dos dispositivos con datos de QA aislados; continuidad de registros y borradores guardados, cierre/revocación reales y regreso desde historial/caché en iPhone. No se pidió al usuario ejecutar ahora ese QA ni se marcó esa aceptación como terminada. Borradores sin confirmación del servidor al cerrar abruptamente y funcionamiento sin conexión pertenecen al bloque PWA; no se promete persistencia de una escritura aún no recibida.

No hubo semillas en cuentas reales, importación de la hoja, commit, push o publicación. Se conservan los demás cambios locales del proyecto.
