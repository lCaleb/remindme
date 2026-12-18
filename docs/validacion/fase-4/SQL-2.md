# SQL-2 · Núcleo conectado y usuario nuevo vacío

Fecha: 2026-12-10. Desarrollo local contra Remindme/development. No es cierre de QA ni autorización de despliegue. Continúa SQL-1, sin alterar migraciones aplicadas ni perder los cambios anteriores.

## Resultado implementado

- Migración 003 aplicada: 14 tablas financieras en total, RLS forzado y rol limitado; compromisos, cuotas, condiciones por fecha, operaciones/aplicaciones, reservas y estado de trabajo. Sin semillas ni escritura en neon_auth.
- API /api/finance: propietario de sesión verificada, lectura coherente, catálogo cerrado de comandos, cálculo financiero en servidor, transacción con versión, hash de idempotencia, auditoría y recibo. No se aceptan snapshots de balances del navegador.
- Proveedor autenticado conectado en todas las pantallas financieras. Formularios/borradores se guardan sin confirmar pagos; los comandos financieros esperan respuesta antes del éxito. Reintentos preservan el mismo sobre tras respuesta perdida. Una lectura antigua no pisa ni bloquea una confirmación nueva. Conflictos exigen recargar/revisar.
- Revisión global de almacenamiento separada de revisión financiera; escribir un borrador no invalida su propia revisión del pago. Cambios ajenos sí se controlan por versión.
- Menú de cuenta en encabezado móvil/escritorio: imagen Google admitida o inicial, nombre/correo, cierre real con navegación completa y aviso a otras pestañas.
- Usuario nuevo sin cuentas, compromisos, cuotas, tipos, categorías, contrapartes, saldos ni operaciones precargados. Estados vacíos de Inicio/Mi dinero guían a crear cuenta; movimientos/pagos guían a crear sus dependencias. Abrir un pago vacío no genera borrador.
- Fixtures financieros movidos a tests/fixtures, inyectados solo por el arnés de pruebas. La app real no lee ni importa almacenamiento financiero local. Catálogo visual técnico responde 404 en modo autenticado y no forma parte del producto; sus muestras de componentes solo están disponibles bajo modo técnico explícito.
- Retirados 39 HTML y dos JSON de mockups/exportaciones en disenos, conservando referencia visual escrita, componentes activos, Inicio aprobado y evidencia histórica. Sin borrar datos reales, captura forzada en Git ni cambios sobre la hoja personal.
- Mi dinero permite descargar JSON propio con cuentas, catálogos, compromisos, programación, registros originales/corregidos, reservas/preferencias y auditoría. Snapshot coherente, dinero exacto y fecha UTC. Sin formularios, pago sin confirmar, credenciales ni registros de otro usuario. No existe importación automática.

## Archivos del bloque

- db/migrations/003_financial_entities.sql: ampliación de esquema y permisos.
- src/lib/server/finance-state.ts, finance-commands.ts, finance-http.ts, finance-export.ts y src/app/api/finance: lectura/escritura, validación, comandos y exportación.
- src/lib/finance-command.ts, finance-wire.ts, empty-finance.ts: intenciones, mapper exacto y estado inicial vacío.
- demo-finance.ts/demo-operations.ts conservan nombres históricos internos; comparten reglas con el servidor, sin inicializador financiero ficticio en producto.
- src/components/finance/server-store.ts y demo-provider.tsx, layout autenticado, formularios/páginas financieras: acceso real, autoguardado, espera de confirmación y errores.
- src/components/auth/session-controls.tsx, finance-workspace.tsx y token account-menu: menú reutilizable e identidad.
- tests/fixtures, global-setup.ts, server-store.spec.ts, server-finance.spec.ts, empty-workspace.spec.ts y auth.spec.ts: datos aislados y cobertura del cambio.
- README, CONTEXTO, ROADMAP, AGENTS, db/README, contrato de servidor y disenos/README: estado vigente y retiro de referencias activas obsoletas.

## Evidencia técnica

- Regresión completa: **140/140** correctas (antes de añadir los dos casos finales). Incluye navegación táctil, formatos COP, formularios, cuotas, reparto, correcciones y accesibilidad automática del alcance existente en arnés local. No representa una sesión real de usuario.
- Estado vacío por la entrada de navegador: **1/1** adicional correcto, recorriendo Inicio, cuentas, Mi dinero, movimiento y pagos sin sembrar datos.
- Proveedor servidor: **4/4** correctas después del último ajuste: espera de acuse, rechazo de saldo arbitrario, borradores antes de confirmar, respuesta perdida sin doble efecto y fallo de lectura antigua sin bloquear estado confirmado. Tres casos ya están incluidos en las 140; no sumar como si todos fueran nuevos.
- SQL real optimizado: **14/14** correctas (1,9 min). Cuentas vacías, catálogos configurables, cuotas/tasas, ingreso/transferencia/pago/corrección, capital/interés, reserva e inclusión histórica, idempotencia/conflictos, contexto RLS, permisos/rollback y exportación exacta aislada. Contextos sintéticos exclusivamente dentro de transacciones revertidas, sin crear usuarios Auth.
- Auth/API: **10/10** correctas con build actual: protección ante cookies inventadas, GET/POST /api/finance y exportación sin sesión, no-store, catálogo 404, origen/callback ajenos, inicio OAuth con credenciales propias y manejo seguro de error. Sin elegir una cuenta Google ni consentir en nombre del usuario.
- Lint, tipos y build correctos; revisión explícita de UTF-8/textos visibles sin mojibake. La compilación incluye /api/finance/export.

## Pendientes conservados

La vuelta completa de Google con cuenta personal, descarga física autenticada, menú/imagen reales y cierre/cambio entre dos cuentas/dispositivos no se pudieron comprobar sin una sesión personal; se mantienen en el QA final, sin solicitarlo ahora. Las pruebas SQL verifican estado persistido y recargado dentro de sus transacciones, no prometen un recorrido físico entre dispositivos.

Transferencias históricas con cortes por cuenta, correcciones posteriores/de inclusiones, asociación tardía de cuenta y abonos que la deuda ya contiene sin registro identificable siguen sin contrato cerrado. La implementación conserva sus protecciones, sin inferir capital/cuotas del saldo. No se marca toda fase 3/4/5 cerrada por migrar el núcleo.

PWA, caché/offline, permisos/suscripciones y ejecución programada de avisos todavía pendientes: último desarrollo antes de QA integrado. No se envían avisos por haber guardado preferencias. No se hizo commit/push, importación personal ni despliegue.

La carga personal será otro proceso: origen autorizado, mapeo de entidades, fecha de corte por saldo/deuda, vista previa, conciliación y confirmación. La app vacía es utilizable sin esa carga.


## Runtime al entregar

Servidor de producción local levantado en puerto 3002 con el último build. En localhost y en el puente HTTPS vigente: acceso 200/no-store; /api/finance y /api/finance/export sin sesión 401/no-store; catálogo /componentes 404. Esto verifica la entrada pública de Caleb, no una sesión financiera autenticada.

Consulta agregada de solo lectura después de las pruebas: cero workspaces, cuentas, compromisos, operaciones y eventos de auditoría persistidos. Los contextos de pruebas se revirtieron; no se dejó una cuenta ficticia. No se borró información para obtener ese resultado.

Revisión final: lint, tipos y build correctos; git diff --check sin errores de whitespace (avisos normales de CRLF/LF). Escaneo de código/textos sin mojibake y sin credenciales privadas completas en archivos versionables ni bundles estáticos. .env.local y fixture generado de navegador permanecen ignorados. No se generaron capturas automáticas.
