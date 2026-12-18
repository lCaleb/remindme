# Recuperación de lectura financiera · 2026-12-11

## Incidente y diagnóstico

El usuario mostró Inicio con identidad de Google válida y «No pudimos consultar tus datos». Ese texto correspondía a una respuesta HTTP fallida de /api/finance (401 se trata por separado); no demostraba ausencia de cuentas ni un fallo permanente de Neon. La sesión autenticada y la conexión SQL respondieron después. El intento original no tenía diagnóstico interno registrado: no se puede reconstruir responsablemente si el origen fue Auth, conexión o consulta.

Se encontraron y reprodujeron defectos del manejo de esa respuesta: load no agrupaba llamadas simultáneas de foco/visibilidad, cada fallo bloqueaba el espacio inmediatamente y se descartaba el motivo del servidor. Dos lecturas de la misma versión podían competir; una respuesta fallida tardía podía bloquear una lectura válida. La recuperación dependía de volver a cargar/enfocar. Además, un POST con respuesta 503 borraba el sobre idempotente de reintento, aunque el servidor pudiera haber guardado.

## Cambio acotado

server-store.ts agrupa lecturas en vuelo y reintenta solo lecturas ante red, timeout o HTTP 408/502/503/504: hasta tres intentos con esperas de 250/750 ms y límite de 15 s por petición. No reintenta sesión inválida/403 ni POST. Respeta cambios locales/revisiones y descarta resultados antiguos. Una primera carga definitivamente fallida permanece bloqueada; un fallo de actualización posterior conserva la vista ya cargada. POST 5xx conserva el sobre original para un reintento explícito con el mismo id, sin mostrar éxito ni enviar otra vez por sí solo.

DependencyFailure conserva únicamente etapa y código seguros de sesión/conexión/transacción; financeFailure registra esos datos con referencia aleatoria y devuelve solo mensaje público/referencia. Sin consultas, URL de conexión, credenciales, cookies, propietario ni importes privados en logs. El cliente muestra la referencia si se agotan los intentos.

Archivos: src/components/finance/server-store.ts; src/lib/auth/server.ts; src/lib/server/database.ts, dependency-failure.ts y finance-http.ts; tests/server-store.spec.ts y finance-http.spec.ts. Sin migraciones, cambios de reglas financieras ni datos personales.

## Evidencia

Antes del cambio: prueba enfocada fallida, esperaba una consulta en vuelo y obtuvo dos. Después: nueve pruebas enfocadas correctas, incluidas recuperación de primera lectura 503, fallo persistente acotado con referencia/bloqueo, respuesta antigua, ausencia de repetición automática de POST, reintento con mismo recibo y redacción de logs. Resultado final: **11/11** pruebas enfocadas correctas, incluyendo no reintentar 401/403; **10/10** pruebas Auth/API correctas. Lint, tipos y build correctos. Servidor reiniciado en 3002 y comprobación real en Chrome con la sesión existente del usuario: recarga de Inicio, navegación a Compromisos y Mi dinero, regreso a Inicio sin error, saldo $0 y colecciones vacías. Sin crear cuentas, compromisos o movimientos de prueba; sin capturas nuevas. Logs del servidor sin errores durante ese recorrido. Revisión explícita UTF-8 y git diff --check sin errores (avisos normales de CRLF/LF). No se repitió toda la batería SQL porque no cambió el esquema ni las reglas de comandos.

Esto corrige el defecto reproducible de carga y deja diagnóstico para identificar futuras fallas remotas. No demuestra retrospectivamente qué servicio falló en la captura original ni garantiza que nunca se interrumpa la red.
