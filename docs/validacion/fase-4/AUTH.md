# Google y sesión de Neon Auth

Fecha: 2026-12-10. Integración local para revisión; no cierra fase 4 ni prueba persistencia financiera.

## Comportamiento

La entrada normal exige sesión y muestra `/auth/sign-in` con el tema y los componentes existentes. El botón inicia Google mediante el SDK oficial. Neon confirmó que el proveedor Google de `development` es `standard`, con credenciales propias configuradas por el usuario. No se añadió ninguna lista de correos permitidos en la app. Google puede limitar el acceso según su estado Testing y usuarios de prueba; abrir al público requiere completar su configuración correspondiente.

El proxy completa el intercambio de OAuth del SDK y protege rutas. El layout financiero vuelve a comprobar la sesión en servidor sin usar la caché de cookie. La API de Auth usa respuestas no almacenables, mensajes de error propios y exige mismo origen en solicitudes que cambian sesión. No basta con enviar una cookie inventada. El destino de regreso debe permanecer dentro de la app; el salto inicial admite únicamente Google o el host de Auth configurado. La sesión se revalida en el cliente al recuperar foco, volver desde historial y periódicamente; un cambio de usuario, ausencia de sesión o error impide seguir mostrando el espacio. El cierre pide invalidación al SDK, avisa a otras pestañas y navega completamente al acceso. No se confirma como probado ese cierre con una sesión real.

Los importes siguen siendo ficticios y locales. Se reutiliza `DemoProvider` con una clave por id de usuario; no se lee ni se importa la clave anónima anterior. Esto evita compartir el demo entre identidades de la app, pero no constituye aislamiento SQL ni almacenamiento cifrado del navegador. La persistencia real será una entrega posterior. El modo público ficticio requiere `REMINDME_MODE=demo` explícito y desactiva la API Auth; faltar variables no activa ese modo.

## Archivos

- `src/lib/auth/server.ts`, `client.ts`, `navigation.ts`: configuración, sesión y destinos/claves compartidos.
- `src/proxy.ts`, `src/app/api/auth/[...path]/route.ts`: protección, intercambio y API del SDK.
- `src/app/auth/sign-in/page.tsx`, `src/components/auth/`: acceso, comprobación y cierre; reutilizan `Panel`, `Button`, `Notice` y tokens existentes.
- `src/app/(demo)/layout.tsx`, `src/components/finance/demo-provider.tsx`, `finance-workspace.tsx`: integrar sesión y separar datos ficticios por usuario; sin cambiar cálculos ni diseño de Inicio.
- `package.json`, `package-lock.json`, `.env.example`: SDK oficial 0.8.2, `server-only`, configuración y comando de pruebas. Se aplica un override acotado de `@better-fetch/fetch` a 1.3.3 dentro de `@neon/auth`: el SDK fijaba 1.3.2, mientras su dependencia OAuth resuelta a 1.7.30 exige 1.3.3. `npm ls` queda sin dependencias inválidas y npm reporta cero vulnerabilidades.
- `playwright.config.ts`, `playwright.auth.config.ts`, `tests/auth.spec.ts`: separar las pruebas del demo de las de Auth.
- `README.md`, `CONTEXTO.md`, `ROADMAP.md` y documentación de fase 4: alcance, acceso abierto a usuarios de Google y evidencia.

En `.env.local` se conserva un secreto aleatorio de cookie solo de servidor. El Client Secret de Google permanece en Neon; no fue solicitado en el chat ni añadido al repo.

## Evidencia

- Compilación, tipos y lint correctos.
- Suite del prototipo: **137 pruebas correctas**, con modo demo explícito. Se ejecutó antes del último endurecimiento exclusivo de Auth; las reglas y componentes financieros no se modificaron después.
- Suite final de Auth: **8 pruebas correctas** sobre el build final. Incluye rutas protegidas, cookie inventada, respuesta sin caché, rechazo de origen externo y callback externo, regreso interno, clave de demo por usuario, accesibilidad y ausencia de overflow a 390/1440 px, inicio de OAuth real y recuperación ante error simulado. La comprobación real de OAuth solicita el redirect a Neon y se detiene antes de entrar en Google; valida host, Client ID con formato Google, callback, state y scope openid. No crea ni selecciona cuentas de usuario.
- Servidor sin variables de Auth: raíz 307 hacia acceso, sin botón habilitado y API 503; acceso cerrado comprobado.
- Puente HTTPS: entrada a Inicio redirige al acceso; vista móvil emulada sin overflow; botón obtiene el redirect Google con el callback esperado. No se seleccionó cuenta ni se completó la sesión. No equivale a prueba física en iPhone.

Durante la prueba se ajustó la validación del primer salto: Neon genera `/auth/sign-in/social/init` con un token temporal antes de redirigir a Google. Se autoriza ese host configurado, sin permitir cualquier URL externa. También se corrigieron dos expectativas de las pruebas (Location relativa y el anunciador de Next con role alert). No se guardaron capturas automáticas exitosas; las de fallo quedan ignoradas.

## Prueba manual pendiente

1. Abrir `http://localhost:3002` o el puente activo y pulsar Continuar con Google.
2. Elegir una cuenta autorizada por la configuración actual de Google y completar el consentimiento. Debe volver a Inicio mostrando la demostración, sin pedir cálculos ni importar datos previos.
3. Recargar, navegar entre secciones y comprobar el nombre de la sesión y Cerrar sesión al pie. Cerrar y abrir una ruta protegida; debe pedir acceso otra vez. Revisar también otra pestaña abierta.
4. Con una segunda cuenta admitida por Google, verificar que no aparecen cambios del demo de la primera cuenta. No se declara hecha esta prueba ni el aislamiento de servidor financiero.

Puente temporal de esta ronda: `https://ejemplo.trycloudflare.com`. Se permitió únicamente ese origen en Neon, además de localhost/127.0.0.1:3002 y 127.0.0.1:3218 para pruebas. El dominio definitivo se añadirá al desplegar; no se habilitaron comodines.

Pendientes: prueba real de regreso/sesión/cierre y dos cuentas, aceptación en iPhone, esquema/rol SQL de ejecución, transacciones e idempotencia y persistencia financiera por usuario. Sin importación, commit, push ni despliegue público de producción.

Referencias: [SDK Next.js](https://neon.com/docs/auth/quick-start/nextjs-api-only), [sesión de servidor](https://neon.com/docs/auth/reference/nextjs-server), [OAuth](https://neon.com/docs/auth/guides/setup-oauth).

## Presencia visual del acceso · 2026-12-10

A petición del usuario, la entrada incorpora marca más visible, titular amplio, composición de dos zonas en escritorio y apilada en móvil, luz ambiental y un detalle botánico vectorial reutilizable `GardenArt`. Se conserva `Panel` y la paleta existente; los nuevos tamaños y fondo viven en Tailwind. La información del demo permanece visible en una nota breve. No se modifican las condiciones de acceso ni las reglas financieras.

El botón reutiliza `Button` con variante Google de fondo neutro y el recurso oficial local `public/brand/google-g.png`, obtenido de https://developers.google.com/static/identity/images/g-logo.png. Los colores del proveedor se centralizan en Tailwind. Se excluyen los recursos públicos `/brand/` del proxy de autenticación para que el logo esté disponible antes de entrar. La prueba de acceso comprueba que la imagen carga realmente, además de accesibilidad y overflow. Referencia de marca: https://developers.google.com/identity/branding-guidelines.

Archivos de este ajuste: pantalla de acceso, GoogleSignIn, Button, nuevo GardenArt, recurso Google, Tailwind, matcher del proxy y prueba/documentación del acceso. La aceptación visual sigue pendiente del usuario.

Validación final del ajuste visual: build con tipos correcto y 8 pruebas de Auth correctas, con logo cargado y accesibilidad en móvil/escritorio. Revisión visual local a 1440×900 y 390×844; comprobación adicional a 684×678: sin overflow y botón visible sin desplazarse en los tres tamaños. Tema claro responde correctamente. Las dos capturas usadas para revisar la composición están ignoradas en docs/validacion/fase-4; no se incluyen en Git. Servidor de localhost:3002 actualizado y túnel conservado. Pendiente aceptación visual del usuario; no se repitió la suite financiera porque no cambió ese flujo.

## Estado vigente de sesión · 2026-12-11

Los pendientes de infraestructura de este registro histórico se actualizaron en SQL-2, SQL-3 y CORRECCIONES. Verificación de regreso, cierre y carreras de respuestas en [SESION-PERSISTENCIA.md](SESION-PERSISTENCIA.md): 51 pruebas relacionadas, 10 Auth/API y un rollback SQL nuevo correctos; reinicio real conservando el estado existente vacío. Los ciclos Google completos, revocación real e iPhone con dos cuentas permanecen para fase 7. No se deben interpretar pruebas con dobles como aceptación de esos casos físicos.
