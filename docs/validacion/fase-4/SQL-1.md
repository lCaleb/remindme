# SQL · checkpoint 1

Fecha: 2026-12-10. Entregable técnico autorizado: contrato monetario, migración inicial y primera API financiera. QA completo del usuario permanece al final del roadmap.

## Implementado

En el proyecto dedicado Remindme, rama development, se aplicaron 001_accounts_and_catalogs.sql y 002_counterparty_field_limits.sql. Hay siete tablas financieras en el esquema remindme, separadas del Auth administrado. La segunda migración corrigió los máximos iniciales de contraparte contrastándolos con CounterpartFields y la obligatoriedad de referencia con saveCounterpart; no se editó la primera ya aplicada.

Se definió un runner transaccional con bloqueo asesor, checksum y rechazo de archivos aplicados modificados/ausentes. Se comprobaron dos ejecuciones posteriores sin repetir DDL. El rol remindme_runtime es limitado y su conexión independiente quedó en DATABASE_URL dentro de .env.local. Se comprobó además la provisión repetida sin cambiar la contraseña. No tiene privilegios para crear tablas en remindme/public ni esquemas en la base, administrar roles, eludir RLS, acceder al esquema neon_auth, borrar cuentas o modificar auditoría/recibos/migraciones.

GET/POST /api/accounts usan identidad de sesión, transacciones, revisión de workspace, auditoría y recibo idempotente. Crear conserva la regla de cuenta en cero; editar conserva saldo, fecha e identidad. El normalizador existente se extrajo a account-policy.ts y lo comparten demo y servidor. El mapper decimal usa BigInt con el límite existente; el dominio SQL rechaza fracciones de centavo en vez de redondearlas.

La protección de origen se extrajo del handler de Auth para compartirla con la API de cuentas. El pool utiliza solo la conexión limitada; no hay fallback a la administrativa. Las lecturas conservan consistencia entre revisión y filas mediante el bloqueo compartido de workspace. Los errores SQL no se devuelven al navegador.

Contrato y formato de comandos: [CONTRATO-SERVIDOR.md](../../modelo/CONTRATO-SERVIDOR.md). Operación y recuperación: [db/README.md](../../../db/README.md).

## Archivos

- db/migrations/001_accounts_and_catalogs.sql y 002_counterparty_field_limits.sql, db/README.md.
- scripts/migrate-database.mjs, provision-runtime.mjs; check-database.mjs reutiliza la nueva configuración común y muestra finance_tables.
- src/lib/server/connection-options.mjs, database.ts, finance-error.ts, request-origin.ts y accounts.ts; src/app/api/accounts/route.ts.
- src/lib/finance-contracts.ts, account-policy.ts y adaptación puntual de saveAccount en demo-operations.ts.
- src/app/api/auth/[...path]/route.ts reutiliza la comprobación de origen; sin alterar el flujo OAuth.
- package.json/package-lock.json, .env.example, playwright.db.config.ts, playwright.config.ts, tests/database.spec.ts y tests/auth.spec.ts.
- Contrato, contexto, roadmap y este checkpoint. .env.local permanece ignorado; no se imprimen credenciales ni se guarda la clave de administración en el repo.

## Evidencia técnica

- db:check: PostgreSQL 17.12, base remindme, TLS verificado, siete tablas financieras y transacción de comprobación de solo lectura.
- **8 pruebas SQL correctas contra Neon**: dinero exacto/límites y rechazo de redondeo; cuenta nueva vacía/cero y edición; idempotencia y revisión; validación de campos/propietario/saldo; RLS con dos usuarios y FK entre propietarios; rol sin privilegios ni acceso a Auth/auditoría; contención con dos conexiones y otro usuario independiente; fallo posterior con reversión de cuenta, revisión, auditoría y recibo.
- Los propietarios sintéticos solo existen dentro de transacciones con ROLLBACK, sin usuarios en Neon Auth. La comprobación posterior de ausencia del workspace restablece un contexto de lectura, por lo que no confunde filas ocultas por RLS con filas eliminadas. Sin semillas financieras persistentes.
- **9 pruebas Auth/API correctas**, incluido rechazo 401 de GET/POST /api/accounts sin sesión antes de procesar datos. Los casos OAuth se detienen antes de seleccionar una cuenta Google.
- **12 pruebas enfocadas de regresión correctas**: finance.spec.ts y money-usability.spec.ts, incluidos crear/editar cuentas y navegación móvil/escritorio. No se repitió la suite completa de 137 casos en esta entrega.
- Build/tipos y lint correctos. Entrada real comprobada en localhost:3002 y el puente HTTPS: /api/accounts devuelve 401 UNAUTHENTICATED sin sesión.

Estas comprobaciones no son QA final ni una prueba autenticada de la UI financiera conectada a SQL. El escenario concurrente verifica contención de creación del mismo workspace e independencia de otro; no equivale todavía a probar dos pagos concurrentes reales.

## Pendiente y siguiente entrega

Las pantallas aún usan DemoProvider/localStorage. No se mezclaron sus cuentas con las tablas nuevas, importaron saldos, borraron mockups ni afirmaron cerradas las fases 3/4. Faltan servicios de catálogos, tablas/servicios de compromisos/condiciones/cuotas y después operaciones financieras completas, borradores, conciliación e historial. La sustitución del proveedor se hará al tener un flujo coherente, conservando la retirada del demo en fase 5.

Los casos abiertos de pagos históricos sin evidencia y correcciones con movimientos posteriores siguen pendientes de contrato; no se añadieron reglas inventadas a esta migración. Cuenta/menú de usuario y aceptación real de sesión también conservan su casilla pendiente. Sin commit, push, importación real ni despliegue de producción. Servidor de desarrollo y puente existentes conservados.
