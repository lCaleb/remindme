# Contexto y decisiones

Actualizado: 2026-12-04. Nombre elegido por el usuario: **Remindme**; «finanzas-personales» es únicamente el nombre técnico de la carpeta.

## Objetivo

PWA de finanzas personales para una persona inicialmente, usable desde iPhone instalado y navegador Android. Debe permitir retomar el uso después de días sin registros. Innegociable: muy fácil de entender, con reglas completas y complejidad resuelta por la aplicación.

Stack acordado: Next.js + TypeScript y Tailwind; posteriormente Google con Neon Auth, PostgreSQL en Neon y despliegue en Vercel. La conexión de datos y las validaciones estarán en servidor. No se guardan credenciales bancarias.

## Diseño aprobado

Estructura de **Jardín de luz**, con el **tema de Luz con raíces**: título dentro del panel, esquinas superior derecha e inferior izquierda amplias, colores suaves, iluminación ambiental, tipografía sans serif y pequeños detalles orgánicos.

La calma permanece cuando hay deudas o poco saldo. No se marchita el jardín ni se usan colores para juzgar al usuario. Alegría sutil al completar acciones confirmadas. El saldo desactualizado no basta para inferir bienestar financiero.

El usuario aprobó la dirección visual y le gustó el prototipo del flujo de pago. Eso no equivale a una app implementada, persistencia real, aceptación de producción ni verificación de las notificaciones.

Revisión posterior del usuario: la presentación en su iPhone fue aprobada por él. Solicitó adaptar escritorio con cabecera y navegación lateral, aprovechando más ancho, y sustituir el desplegable nativo por uno propio de Remindme. Esa aprobación del iPhone es un reporte del usuario; las pruebas del agente en móvil usan tamaños emulados.

Navegación acordada después: en móvil, barra fija al borde inferior y visible durante el scroll, con el tema sólido actual, sin vidrio. Reservar espacio final y área segura para no cubrir contenido ni controles. En escritorio sigue lateral. Se ajusta como parte de fase 1 antes de construir las pantallas de fase 2.

Exploración posterior solicitada: conservar la clásica y crear una variante flotante tipo cápsula, con vidrio, inspirada en la referencia verbal a Instagram/Facebook. Se muestran una a la vez con controles de ida y vuelta en el catálogo, como componentes separados con comportamiento compartido. No se afirma que sea una réplica exacta de una referencia anterior no disponible ni se ha elegido todavía una variante final. La clásica sigue como opción inicial; el lateral de escritorio se conserva en ambas.

## Reglas posteriores al contexto original

Decisión final de navegación: el usuario descartó la clásica y el comparador. Solo se usa la flotante de vidrio con tinte verde salvia y burbuja deslizante; en escritorio se mantiene lateral. Las capturas de validación no se versionan; generar imágenes solo si son necesarias para diagnóstico/revisión local, no en todas las pruebas exitosas.

- Compromisos sin intereses: abonos por fecha, cuotas antiguas primero y futuras después; se admiten anticipos parciales y completos. Las cuotas cubiertas quedan en $0.
- Banco: el pago puede incluir capital, intereses, seguros y cargos. Pueden variar y editarse. Si falta el desglose, se registra el pago y se deja conciliación pendiente; no se inventa reducción de capital.
- Abono extraordinario a capital se distingue de pagar o adelantar cuotas y requiere aplicación confirmada.
- Nombre del tipo y modalidad financiera son independientes; puede existir un préstamo personalizado con intereses.
- Ahorros recurrentes sin fin: acumulado y meta opcional, no saldo de deuda. Transferencias entre cuentas propias no son gastos.
- Registrar ingreso y repartirlo son pasos conectados, pero independientes. Reservar mantiene pendiente la cuota; confirmar pago la cubre.
- Se puede registrar un pago sin ingresos previos, sin cuentas o eligiendo no descontar saldos.
- Cada pago puede salir de banco, billetera, efectivo o no afectar cuentas. Se muestra su efecto antes de confirmar.
- Importe sugerido editable, menor o mayor; al abandonar el campo vacío vuelve el valor sugerido. Un cero explícito no se confunde con campo vacío.
- Saldo insuficiente: antes de confirmar, actualizar saldo real o continuar dejando saldo visible en $0. Conservar pago completo y diferencia por conciliar. No arrastrar esa diferencia para descontarla de ingresos futuros.
- «Recibí dinero» suma; «Actualizar saldo real» ajusta el total fechado y no cuenta como ingreso/gasto; «Registrar salida» descuenta.
- Borradores conservan lo escrito sin afectar saldos, cuotas ni avisos. Al volver se revisan fecha, saldo y cambios. El pago original se conserva mientras una corrección no esté confirmada.
- Confirmaciones/reintentos no duplican operaciones. Un pago repartido tiene una sola salida de caja y aplicaciones atómicas.
- Los avisos se basan en datos confirmados; una reserva o borrador no cancela el vencimiento. Un aviso abre el estado actual del compromiso.

## Estado de fuentes

El contexto original se conserva en `CONTEXTO-ORIGINAL.txt`. La fuente revisada fue Google Sheets «Control financiero y cadenas», con siete pestañas y última modificación observada el 30/11/2026.

URL: https://docs.google.com/spreadsheets/d/16h6KHj2zrfkvh1-jrin9gMV6mdgY34jXwp6ZjlC-sYY/edit

Sus valores no se consideran saldos actuales confirmados. La recuperación y verificación local del XLSX sigue pendiente. No se modificó la hoja. Fechas, saldos estimados, cortes y mapeo deben confirmarse antes de importar.

## Orden de trabajo autorizado

1. Roadmap y preservación de diseños/contexto.
2. Proyecto y stack base; tema y componentes reutilizables.
3. Pantallas con datos ficticios, partiendo del diseño aprobado.
4. Modelo de datos, autenticación, Neon y SQL.
5. PWA, avisos, carga inicial y despliegue según el roadmap.

No hace falta producir nuevas maquetas para cada pantalla antes de empezar. Se conservan las decisiones ya acordadas y se valida proporcionalmente cada fase.
