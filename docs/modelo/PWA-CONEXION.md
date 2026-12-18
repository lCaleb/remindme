# PWA: conexión, datos y recuperación

Fecha de definición: 2026-12-12. La sección de implementación al final registra el estado del primer bloque. QA integral y aceptación física permanecen en fase 7.

## Decisión de producto

La primera PWA permite abrir recuperación de conexión y ayuda general previamente descargada. Los datos financieros requieren sesión verificada y respuesta del servidor. No incluye consulta financiera offline, base financiera local ni cola de pagos para enviar después.

Esto conserva PostgreSQL como fuente de verdad y el aislamiento existente. No cambia las reglas de saldos, capital, intereses o correcciones. Una instalación nueva necesita conexión para preparar sus recursos; no se promete apertura offline antes de esa preparación.

| Acción | Sin conexión, tras preparación previa | Con conexión y sesión verificada |
| --- | --- | --- |
| Abrir desde el icono | Marca, aviso y Reintentar; sin identidad ni cifras privadas | Recuperar el espacio del usuario |
| Ayuda general | Textos estáticos sin datos personales | Ayuda general y contextual |
| Consultar cuentas, saldos, compromisos, historial, calendario o contrapartes | No mostrar copias antiguas | Consultar datos confirmados |
| Crear/editar cuentas, compromisos, categorías o contrapartes | No iniciar ni confirmar cambios | Guardado confirmado por servidor |
| Pagos, ingresos, salidas, transferencias y correcciones | No ejecutar ni poner en cola | Revisión, transacción e idempotencia |
| Saldo real, tasa, reservas y preferencias | No confirmar cambios | Guardado confirmado por servidor |
| Recuperar un borrador guardado | No descargarlo ni mostrarlo desde caché | Recuperar para el mismo usuario y revalidar |
| Editar/descartar borradores | Pausar editor; no presentar un descarte como persistido | Guardar/descartar sin afectar pagos confirmados |
| Google y comprobación de sesión | No | Verificar antes de mostrar datos |
| Cerrar sesión | Bloquear la vista local al solicitar salir; no prometer cierre remoto sin respuesta | Confirmar cierre, limpiar memoria y avisar a otras pestañas |
| Exportar | No generar una exportación nueva | Descargar desde servidor; archivos ya descargados quedan bajo control del usuario |
| Activar/desactivar push | No confirmar cambios remotos | Acción explícita, permiso y registro por usuario/dispositivo |
| Abrir un aviso recibido | Recuperación de conexión, sin detalle financiero cacheado | Verificar sesión y consultar el destino vigente |

## Borradores y retorno

Al perder conexión se pausa consulta/edición financiera cuando no puede comprobarse sesión o datos. Ocultar también modales, menús y vistas restauradas desde historial. No mostrar saldo cero ni ejemplos como sustituto de datos inaccesibles.

Conservar entradas pendientes en memoria mientras la instancia siga viva. No copiarlas a localStorage, IndexedDB o Cache Storage como respaldo privado. Si se cierra abruptamente o el sistema descarta la app, solo se garantiza recuperar lo que el servidor había confirmado. Intentar guardar al salir no garantiza que llegue.

Distinguir «Guardando borrador», «Borrador guardado» y «Cambios sin guardar». Cambiar un campo o iniciar un envío no demuestra persistencia. No crear un borrador por abrir un formulario sin editarlo; no introducir caducidad o descarte automático de borradores SQL.

Al reconectar: verificar sesión primero, luego estado y revisión. Para la misma cuenta, conservar entradas locales compatibles para revisión sin pisar cambios de otra pestaña; un conflicto no se fusiona silenciosamente. Si cambió la cuenta o terminó la sesión, retirar entradas privadas anteriores. Retomar un borrador nunca confirma un pago.

Lecturas: recuperación acotada. Escrituras financieras y descartes: reintento explícito; nunca reenviarlos por un evento online, background sync o apertura de PWA.

Si el usuario solicita salir sin conexión, mostrar «Vista bloqueada; cierre de sesión pendiente». No volver a mostrar datos automáticamente al recuperar red: ofrecer completar el cierre remoto antes de entrar en otra cuenta. No confundir una vista bloqueada con una sesión Google/Neon ya revocada.

## Pago enviado sin respuesta

Una pérdida de conexión o timeout no demuestra que el pago haya fallado. Estados requeridos:

| Estado | Texto orientativo | Comportamiento |
| --- | --- | --- |
| No enviado | «Necesitas conexión para guardar este pago.» | Ningún efecto; conservar entrada en memoria |
| Envío sin resultado concluyente | «No pudimos confirmar si se guardó. Revisa antes de repetirlo.» | Sin éxito local ni afirmación de que no hubo efecto |
| Confirmado por servidor | «Pago registrado.» | Estado confirmado y registro en historial |
| Rechazo conocido/conflicto | Explicar qué revisar | No reenviar ni confirmar automáticamente |

Mientras siga abierta la instancia, el reintento conserva el mismo sobre idempotente y contenido. Tras reapertura, consultar SQL y la operación identificable antes de ofrecer repetir; no crear un pago nuevo para resolver un resultado dudoso. Si el resultado no puede establecerse, mantener la incertidumbre y orientar a revisar historial. No prometer que sobrevivirá un sobre que nunca se persistió.

## Caché, sesión y actualización

- Lista pública permitida: recuperación, ayuda estática, marca/iconos, manifest y recursos estáticos necesarios de esa versión. Fallback independiente de layouts autenticados y de Google.
- Excluir `/api/**` (incluidos Auth/exportación), HTML autenticado, cargas RSC/prefetch, fotos de perfil, URLs con consultas privadas y respuestas con cookies o datos del usuario. No-store no sustituye la exclusión explícita en el worker.
- Las APIs sin conexión fallan como APIs: nunca responderles con HTML del fallback y estado 200. Las navegaciones sin red llevan a recuperación pública.
- El worker no calcula dinero, decide propiedad o confirma comandos. No incorporar base financiera local ni sincronización financiera en segundo plano.
- Conservar las protecciones de memoria, portales y regreso desde caché del navegador. No recuperar una sesión por tener assets o páginas públicas descargados.
- `navigator.onLine` es un indicio para el mensaje, no prueba de disponibilidad de Auth/Neon ni el único motivo para impedir una petición. La recuperación requiere respuesta válida; distinguir 401, conflicto, fallo de red y servicio temporalmente no disponible.
- Versionar cachés públicas. Ofrecer actualización sin recargar durante un formulario, con entradas pendientes o un pago en vuelo. No borrar borradores SQL ni mezclar versiones incompatibles.

## Avisos y conexión

El servidor calcula avisos sobre estado confirmado, zona America/Bogota y preferencias vigentes; nunca sobre borradores ni temporizadores de una pestaña. Mantener vencimientos e inactividad independientes y primer aviso de inactividad a los 46 días por defecto, configurable y desactivable.

Pedir permiso mediante «Activar avisos», después de explicar su función, no al primer acceso. Mostrar contenido genérico sin importe, banco, nombre de deuda o contraparte en la pantalla bloqueada. Al abrir, verificar sesión y destino propio antes de consultar datos.

Sin conectividad del dispositivo no prometer entrega inmediata ni hora exacta al regresar. Definir vencimiento de envíos pendientes para evitar avisos antiguos acumulados; comprobar duplicados, preferencias y suscripciones caducadas. No prometer retirar un aviso ya entregado al sistema.

Cerrar/cambiar cuenta debe inhabilitar la asociación anterior de suscripción en servidor antes de asociar ese dispositivo a otra cuenta. La limpieza local offline no equivale a baja remota confirmada. La recepción, permisos e instalación se comprobarán en el dispositivo concreto.

La tarea Node se ejecuta cada 15 minutos de 08:00 a 19:59 en Bogotá. Un evento pendiente caduca a medianoche local. El proveedor y los costos de ejecución continua se revisan antes del despliegue.

## Evidencia del código revisado y trabajo pendiente

- `server-store.ts`: SQL remoto, formularios pendientes en memoria y autoguardado; GET acotado, POST con timeout y reintento explícito. Sin respaldo financiero local.
- `session-monitor.ts`, `session-boundary.tsx`, `session-visibility.ts`: sesión sin caché, ocultación al regresar/fallar, cierre coordinado y retirada de portales. El error actual de sesión no es todavía una experiencia offline diseñada.
- `finance-http.ts`: private/no-store. `proxy.ts`: protege navegaciones; hará falta permitir explícitamente los nuevos recursos públicos de PWA.
- `layout.tsx` y `public/`: sin manifest, worker, fallback, iconos PWA o registro push.
- `finance-workspace.tsx`: el mensaje genérico «No se guardó el cambio» debe distinguir una respuesta dudosa de un rechazo confirmado conforme a esta política.

Reutilizar proveedor, validaciones, Notice/Modal, tema y controles existentes. No crear otro almacén financiero, motor de pagos o autenticación paralela. Esta entrega cambia exclusivamente documentos, sin afirmar implementación ni pruebas de PWA.

## Orden y criterios técnicos

1. Instalación: manifest/iconos/metadatos, registro/actualización del worker, fallback/ayuda pública y rutas/caché permitidas.
2. Recuperación: pausa, guardado pendiente frente a confirmado, resultado incierto, retorno con revisión y ausencia de cola financiera.
3. Avisos: contrato de suscripciones/servidor y planificación, configuración autorizada, permisos, envíos genéricos, deduplicación/vencimiento y cambio de cuenta.
4. Pruebas técnicas por entrega: offline tras primera descarga, apertura fría/caliente, API sin fallback, cachés sin datos privados, respuestas perdidas, cambio de usuario, worker nuevo durante edición y aislamiento de push. Fixtures aislados, sin ejemplos en cuentas reales.
5. Fase 7: Google completo, datos confirmados en dos dispositivos, instalación y recepción física de avisos con PWA cerrada, flujos integrados y aceptación visual. No se solicita ese QA para comenzar el desarrollo.

Preparar HTTPS y origen autorizado para verificación móvil. Un túnel cambiante de desarrollo no sustituye el origen estable de publicación. No se cambiaron dominios, permisos, configuración externa o despliegue en esta revisión.

## Fuentes técnicas consultadas

- [MDN: Navigator.onLine](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine): heurística de conectividad, no comprobación fiable del servicio remoto.
- [MDN: Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API): contexto seguro, caché explícita y ciclo de instalación/activación.
- [WebKit: Web Push para apps añadidas a Inicio](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/): permiso por acción directa y Home Screen apps. La compatibilidad concreta se verifica al implementar; leer esta referencia no prueba recepción física.

## Primer bloque implementado

El manifest y los iconos permiten preparar la instalación. El worker descarga la página pública y sus hojas de estilo. Su lista de caché excluye las rutas privadas y la API. Si una navegación no tiene red, abre la recuperación. El botón Reintentar usa navegación directa y funciona aunque los scripts de la página no carguen.

El worker espera a que se cierren las ventanas que controla la versión anterior. Al activar, elimina sus cachés públicas antiguas. Cambios en la página de recuperación o en sus recursos deben acompañarse de un incremento de la versión de caché de `public/sw.js`. [Guía de PWA de Next.js](https://nextjs.org/docs/app/guides/progressive-web-apps).

El proveedor pausa el autoguardado al perder red y conserva entradas en memoria. El reintento lo inicia el usuario. Un envío financiero sin respuesta se muestra como incierto. En la misma ventana, una lectura puede reconocer la confirmación por el identificador del pago. Al reabrir se cargan los registros y borradores confirmados por el servidor. Si ya se perdió el contexto en memoria, la pantalla offline indica consultar primero el historial.

Quedan por verificar con dispositivos reales la instalación, el regreso con sesión y borradores reales, y la actualización con un formulario abierto. La entrega externa y la recepción física se verifican según la [guía de revisión](../validacion/REVISION-Y-DESPLIEGUE.md).

Pasaron 35 pruebas enfocadas de navegador, proveedor y sesión, y 11 de acceso/API. El build con TypeScript y ESLint también pasaron. La simulación de red verifica iconos, la pantalla offline con ayuda y regreso, la exclusión de la API de la caché, el reintento manual del borrador y el reconocimiento de un pago cuya respuesta se perdió.
