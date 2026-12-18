# Remindme · Revisión y despliegue

## Revisión de producto

Usar dos cuentas de QA distintas de la cuenta personal, en el mismo origen HTTPS estable y autorizado en Neon Auth. Mantener los datos de QA en un entorno separado. No importar la hoja ni precargar ejemplos. Si se cambia de origen, se instala y activa la PWA de nuevo.

| Recorrido | Resultado que se debe comprobar |
| --- | --- |
| Entrar con Google en iPhone y escritorio | Mismo usuario y saldos en ambos. Otro usuario empieza vacío. Revocar la sesión y volver con Atrás no revela registros. |
| Mi dinero sin compromisos | Crear cuenta y efectivo, registrar entrada, gasto, transferencia y conciliación. Las transferencias no duplican ingresos. |
| Compromisos | Crear tipo y contraparte, programar cuotas variables y una deuda abierta. Volver conserva el origen, editar conserva lo ya abonado. |
| Pagos | Parcial, exacto, anticipado y repartido. Una sola salida, capital e intereses diferenciados, reservas y saldo real respetados. |
| Histórico y correcciones | Comparar saldo, deuda, historial y exportación antes y después. No repetir efectos incluidos ni eliminar operaciones posteriores. |
| Conexión y concurrencia | Editar en dos pestañas, interrumpir la red y volver. Verificar Reintentar, revisión de conflictos y que un pago incierto no se repita. |
| Instalación | Abrir desde Inicio de iPhone y Android. Revisar teclado, navegación, foco, zoom, scroll, contraste y recuperación sin conexión. Cerrar con borrador guardado, reabrir y descartar. |
| Actualización | Con formulario y pago en vuelo, publicar la versión de QA en ese mismo origen. La ventana actual no se recarga. Al cerrar todas las ventanas se activa la siguiente versión. |
| Permisos | En Ajustes, probar denegar, desbloquear, activar y desactivar. Cambiar de cuenta no debe activar avisos de la nueva cuenta. |
| Entrega | Aplicar la prueba de abajo, tocar el aviso, confirmar que el detalle es actual. Cerrar sesión y comprobar la baja. |

Anotar por fallo el dispositivo, origen, versión, paso y resultado sin incluir datos financieros ni credenciales. Repetir el caso tras corregirlo. No marcar aceptación hasta completar la revisión física.

## Prueba de avisos con la app cerrada

1. En una base exclusiva de QA, usar claves propias de ese ambiente y un contacto VAPID válido. Verificar que no haya otro proceso de envío activo.
2. En el iPhone, añadir la app a Inicio desde Safari, abrir el icono, iniciar sesión y activar avisos en Ajustes. Crear un compromiso de QA con cuota pendiente para hoy y aviso personalizado de cero días.
3. Cerrar la PWA. En el servidor de QA, ejecutar `npm run push:check`. Debe aparecer un candidato para el único dispositivo. Esta comprobación revierte las reservas del envío.
4. Solo en ese ambiente y con el dispositivo de prueba autorizado, ejecutar `npm run push:send`. Repetir la comprobación en seco. El candidato aceptado ya no debe figurar. La aceptación del servicio push no prueba la recepción física.
5. Comprobar texto genérico, apertura y detalle. Repetir con pago previo, excepción apagada, otra cuenta y baja. Para inactividad, ajustar a un día, cerrar y no abrir esa cuenta en ningún equipo hasta el día siguiente en Bogotá.

## Operación

- Ejecutar la web con Node y el proceso de avisos con `npm run push:worker` en un servicio persistente. Como alternativa, programar `npm run push:send` desde el servidor cada 15 minutos de 08:00 a 19:59 de Bogotá. Elegir una sola modalidad. La web por sí sola no arranca el proceso. No hay un endpoint público de envío.
- La tarea necesita la conexión de ejecución limitada, NEON_DATABASE_NAME y VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY y VAPID_SUBJECT. Generar el par una vez por entorno con `npm run push:keys` en un entorno privado y configurar un contacto real. No reutilizar las claves locales. Rotarlas exige volver a suscribir los dispositivos.
- Supervisar los contadores planned, accepted, failed, expired, removed y skipped. Alertar si falta una ejecución durante la franja o hay errores repetidos. No registrar URLs de suscripción, identificadores personales, tokens ni cuerpos.
- Una cuota con saldo genera un aviso el día elegido. El valor personalizado prevalece sobre la preferencia general. Los recordatorios de inactividad se calculan por días de calendario desde el último acceso registrado, con repetición configurable. Los eventos vencen a medianoche de Bogotá. Hay hasta tres intentos separados al menos 15 minutos, con identificador estable para agrupar duplicados. La entrega externa no garantiza exactamente una recepción.
- La comprobación en Ajustes puede desactivar un dispositivo de otra cuenta solo al demostrar que posee la suscripción completa. La baja elimina sus eventos. Los avisos ya aceptados por el sistema operativo no se pueden retirar desde el servidor.

## Antes de publicar

1. Validar límites y costo de hosting, proceso, conexiones y Neon. Configurar origen definitivo, HTTPS, Google OAuth y callbacks de Neon. Separar secretos de QA y producción. No usar REMINDME_MODE=demo.
2. Verificar destino, respaldo y restauración en una rama aislada. Seguir db/README.md. Usar credenciales administrativas solo para migrar y aprovisionar el rol. El servidor web y el proceso de avisos usan el rol limitado.
3. Ejecutar lint, build, test:ui, test:auth y test:db en QA. Revisar y aprobar la matriz. Publicar solo con autorización. Comprobar sesión, lectura, escritura, apertura offline y entrega desde el dominio final.
4. Para detener envíos, parar el proceso o la programación. Ante regresión, restaurar la versión anterior de la web y conservar las tablas aditivas. No borrar historial ni modificar migraciones aplicadas. Si hay daño de datos, restaurar en otra rama, verificar y autorizar el cambio de destino antes de mover tráfico.
