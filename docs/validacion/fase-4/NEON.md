# Preparación de Neon

Fecha: 2026-12-10. Avance de infraestructura de desarrollo autorizado por el usuario; no cierra las fases 3 o 4.

## Recursos verificados

- Proyecto dedicado: Remindme.
- Rama: `development`. Base: `remindme`.
- PostgreSQL 17.12, AWS Ohio (`aws-us-east-2`). Organización en plan gratuito; cómputo fijo de 0,25 CU. Se conserva la suspensión predeterminada: el plan rechazó modificar su intervalo y no se cambió de plan.
- El proyecto previo `my-first-project` no se modificó.
- La creación se ejecutó por la API oficial con la clave guardada localmente por el usuario. La conexión MCP de este chat aún conserva su autorización anterior; no se presenta como reconectada.

## Configuración y comprobación

`.env.local` guarda los identificadores y `DATABASE_ADMIN_URL`; permanece ignorado. `.env.example` contiene solo nombres y valores vacíos. La clave de administración de Neon no se guarda en el repositorio ni en la aplicación.

Se eligió `pg` 8.23.1 como único driver SQL. `scripts/check-database.mjs`, ejecutado por `npm run db:check`, exige el nombre de base esperado y un host Neon, valida el certificado TLS y abre `BEGIN READ ONLY`. Consulta identidad de base, versión, modo de transacción y número de tablas públicas; termina con `ROLLBACK`. No imprime credenciales ni mensajes completos del driver. El TLS se comprueba en la conexión del cliente: Neon termina TLS en su proxy, por lo que `pg_stat_ssl` del servidor no prueba ese tramo.

Resultado real: conexión correcta, base `remindme`, PostgreSQL 17.12, transacción de solo lectura, TLS autorizado y **0 tablas públicas**. La instalación del driver terminó sin vulnerabilidades reportadas por npm.

Validación local del cambio: `npm run lint`, `npm run typecheck` y `npm run build` correctos; `npm run test:ui -- tests/finance.spec.ts` con **8 pruebas correctas**. El recorrido existente parte de Inicio, entra en Compromisos, registra un pago y consulta Mi dinero, a 390 y 1440 px; comprueba también borradores, saldo insuficiente y accesibilidad. Estas pruebas siguen siendo del demo. No se ejecutó nuevamente la suite completa de 137 casos ni se atribuye esa evidencia antigua a este cambio.

`.env.local` verificado con `git check-ignore`. Sin credenciales locales de Neon en los archivos modificados comprobados ni en los bundles JavaScript de `.next/static`. Revisión de UTF-8 sin mojibake y `git diff --check` sin errores. Sin commit ni push. No se comprobó el iPhone físico ni el puente en esta ronda; el servidor temporal de pruebas se cierra al terminar.

## Límites y siguiente paso

Las pantallas siguen usando el demo local. No se aplicaron migraciones, crearon usuarios, importaron datos ni publicó la app. La credencial administrativa no será la credencial de ejecución del servidor. No existe todavía una garantía de aislamiento o persistencia financiera.

Siguiente entregable: configurar Neon Auth y Google para desarrollo e integrar la sesión en servidor, sin limitar a un correo propio (decisión posterior del usuario). Después, cerrar y probar el contrato SQL antes de aplicar migraciones; persistir operaciones con propiedad, transacciones e idempotencia. Las conciliaciones de deuda sin evidencia suficiente conservan su restricción actual hasta definir su contrato.

Referencias: [proyectos Neon](https://neon.com/docs/manage/projects), [API keys](https://neon.com/docs/manage/api-keys), [Neon Auth](https://neon.com/docs/auth/overview). Las credenciales compartidas de Google ofrecidas por Neon son para desarrollo; producción requiere configuración propia.

## Activación de Auth · 2026-12-10

Se habilitó Managed Better Auth por la API oficial exclusivamente en la rama `development` y la base `remindme`. La respuesta confirmó `auth_provider=better_auth`, el esquema `neon_auth`, una URL base y una URL JWKS. La URL base quedó en `.env.local`. Esta activación incorpora el esquema administrado de autenticación; no crea tablas financieras propias. El resultado de cero tablas públicas de la comprobación previa sigue siendo evidencia de aquella comprobación.

Callback de Google para el cliente web: `{NEON_AUTH_BASE_URL}/callback/google`. Pendientes las credenciales OAuth propias del usuario, la integración SDK, las restricciones de acceso y probar un inicio de sesión real. No se declara funcional la autenticación de las pantallas.
