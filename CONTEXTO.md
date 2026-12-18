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
- Banco: el pago puede incluir capital, intereses y cargos. Desde el ajuste autorizado el 2026-12-07, el modo automático calcula una distribución estimada; sin tasa reduce provisionalmente capital, identificándolo como estimado y dejando intereses por confirmar. La opción explícita de registrar sin calcular ni reducir capital y todos los registros anteriores conservan su comportamiento.
- Abono extraordinario a capital se distingue de pagar o adelantar cuotas y requiere aplicación confirmada.
- Nombre del tipo y modalidad financiera son independientes; puede existir un préstamo personalizado con intereses.
- Los tipos son un catálogo configurable por el usuario: crear, reutilizar y editar sus nombres desde el compromiso. No se ofrecen «Cadena», «Deuda bancaria» o «Ahorro» como tipos obligatorios. «Qué debe hacer cada pago» expresa la regla por separado: reducir deuda, cubrir cuotas/aportes o acumular dinero; los intereses se habilitan explícitamente en una deuda. Los códigos internos anteriores se conservan por compatibilidad, sin convertirse en etiquetas impuestas.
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

## Implementación local de fase 2

La demostración incluye las pantallas y flujos del roadmap de fase 2. Los datos se conservan solo en el navegador; las estructuras de `demo-finance`, `demo-schedule` y `demo-operations` son reglas de demostración, no contratos definitivos de SQL.

Las recurrencias sin fin se proyectan por 12 meses y se amplían al consultar el calendario o registrar anticipos; días que no existen se ajustan al último día del mes. Las excepciones pueden omitir, mover o cambiar el importe de una ocurrencia. No se presenta una recurrencia abierta como deuda infinita.

Una reserva reduce el disponible libre, mantiene el saldo en cuenta y deja las cuotas pendientes. Al confirmar el pago se aplica una sola salida de dinero y se libera la reserva correspondiente. Ingresos, salidas, ajustes de saldo, transferencias propias y desembolsos de cadenas son operaciones distintas.

La corrección directa de un pago nuevo está disponible mientras no haya cambios posteriores: el original permanece confirmado durante la edición y se conserva como sustituido al confirmar el reemplazo. Si hay movimientos posteriores, se bloquea la sustitución para no sobrescribirlos. Los registros anteriores que no guardaban revisión reversible conservan su historial. La edición de compromisos con pagos mantiene sus cuotas y modalidad; nombre, meta, contraparte, fijación y avisos siguen siendo editables.

Las preferencias de vencimiento e inactividad se guardan sin simular envíos. La verificación local y la aceptación del usuario en iPhone siguen siendo evidencias diferentes.

## Estado de fuentes originales

El contexto original se conserva localmente en `CONTEXTO-ORIGINAL.txt`. La fuente revisada fue Google Sheets «Control financiero y cadenas», con siete pestañas y última modificación observada el 30/11/2026.

El enlace se conserva solo en la configuración local.

Sus valores no se consideran saldos actuales confirmados. La recuperación y verificación local del XLSX sigue pendiente. No se modificó la hoja. Fechas, saldos estimados, cortes y mapeo deben confirmarse antes de importar.

## Orden de trabajo autorizado

1. Roadmap y preservación de diseños/contexto.
2. Proyecto y stack base; tema y componentes reutilizables.
3. Pantallas con datos ficticios, partiendo del diseño aprobado.
4. Modelo de datos, autenticación, Neon y SQL.
5. PWA, avisos, carga inicial y despliegue según el roadmap.

No hace falta producir nuevas maquetas para cada pantalla antes de empezar. Se conservan las decisiones ya acordadas y se valida proporcionalmente cada fase.


Corrección del formulario de compromisos: cuatro secciones ordenadas (datos, cuotas/intereses, a quién pagas, avisos/revisión) y acción principal al final. El desglose previsto guarda importes COP de capital, intereses y cargos por cuota/rango, separados del desglose real del pago; debe sumar la cuota total, que ya los incluye. Puede quedar desconocido. Para recurrencias se usa un desglose habitual y no se inventa el de excepciones de otro importe. Al pagar aparece como referencia y solo se copia por acción explícita si el importe coincide con una cuota completa sin abonos. La contraparte se puede crear/editar dentro del formulario reutilizando campos y servicio del catálogo. Guardarla es independiente de confirmar el compromiso y la edición de un registro compartido actualiza sus usos. El borrador de contraparte se recupera y debe guardarse o cancelarse antes de revisar. Los compromisos con pagos conservan la protección de sus cuotas y modalidad. Sin cambios en fases de autenticación o base de datos.


Cards y formularios de administración: la referencia es la card del saldo de Inicio, no la de contrapartes. `Panel` conserva la variante principal `hero`; `content` comparte las esquinas con luz sutil y `list` usa una superficie discreta sin repetir el brillo ni animar cada fila. Se estudia cada aplicación y se mantienen listas simples cuando una card no aporta jerarquía. Contrapartes, el listado de compromisos y las cuentas de Mi dinero reutilizan esta base. Las pantallas de administración de Contrapartes, Cuentas y Categorías muestran primero los registros y pliegan la creación con `FormDisclosure`; editar abre el editor, guardar/cancelar lo recoge y devuelve el foco. Los borradores de contraparte se conservan al plegar o recargar y se descartan al cancelar explícitamente. Las altas directas de compromiso y movimientos siguen abiertas. El acceso «Añadir cuenta» indica intención de creación mediante `?crear=1` y abre su formulario directamente.


Las fechas de próximos pagos recuperan la ficha mes/día y el conector vertical tenue del diseño original. La línea une solo filas consecutivas de un mismo grupo y termina en la última ficha; no se conectan cards separadas ni secciones distintas. Las cards de Compromisos usan la misma ficha reutilizable. Se conserva la fecha completa con año para lectura y accesibilidad. Mantener este detalle discreto, con colores del tema y medidas en Tailwind.


## Cierre de fase 2 y revisión progresiva

Por acuerdo del usuario, la fase 2 cierra como prototipo funcional. El usuario revisa pantallas y claridad desde el iPhone por el puente; el agente mantiene la verificación técnica. No se exige repetir flujos financieros completos sobre datos ficticios. La aceptación de extremo a extremo se realiza tras integrar backend y persistencia. Calendario, avisos y ajustes quedan aplazados para revisión funcional. Las dudas de reglas que afecten al modelo de datos se resuelven antes de implementarlo.

Mi dinero conserva sus cards de cuentas y reduce las acciones visibles a recibir dinero y registrar salida. Transferencias, apartados y administración se agrupan en «Más opciones». Apartar significa separar dinero para un compromiso, sin sacarlo de la cuenta ni marcar cuotas pagadas; el dinero libre disminuye hasta pagar o liberar el apartado. La cuenta tiene nombre libre y tipo banco/billetera/efectivo; editar esos datos mantiene saldo e historial y los datos locales anteriores siguen admitidos. Las fichas de fecha de las cards de compromisos van arriba a la izquierda y no repiten la fecha escrita. Los inputs móviles usan 16 px como mínimo sin bloquear zoom manual. Los desplegables táctiles no abren el teclado automáticamente; los cambios locales no fuerzan scroll al inicio, pero las nuevas pantallas y pasos de revisión empiezan arriba.

## Propuesta pendiente: resumen contextual en lugar del bloque global repetido

Estado: propuesta para discutir, sin sustituir el bloque actual. No añadir otro listado de importes globales al final de todas las pantallas.

- Inicio: «Tu próximo paso», con un máximo de dos asuntos concretos (retomar un borrador o revisar el próximo vencimiento) y una acción directa por asunto. Sin duplicar cuentas ni próximos pagos ya mostrados.
- Compromisos: resumen de la selección actual, con pendientes/próximos vencimientos y un acceso a filtrar o abrir el compromiso correspondiente. No volver a listar las cuentas. Si no hay pendientes, mostrar un estado claro sin invitar a un pago inexistente.
- Mi dinero: resumen de movimientos recientes con fecha, origen e importe y acceso al detalle; si ya están en la pantalla, usar ese bloque existente en vez de duplicarlo. Los saldos permanecen en sus cards. Mostrar un aviso accionable solo cuando haya algo que revisar.
- En móvil, cada bloque aparece dentro de su contexto y solo si ayuda a decidir o actuar. En escritorio puede ocupar el lateral. Calendario y ajustes no se incorporan aquí hasta retomar su revisión.

La composición y prioridades finales requieren aprobación visual. No se implementó este reemplazo en las correcciones actuales.


Regreso y selección de pagos: las filas de Inicio se activan completas, incluido texto y fecha. Si la navegación identifica un compromiso, se abren directamente sus datos de pago, sin volver a mostrar otras deudas. La selección general sigue disponible al iniciar un pago sin compromiso o al volver a elegir. Cada vista/paso tiene regreso arriba; revisar permite volver a los datos, editar desde selección permite volver a elegir, y las entradas directas vuelven a su origen explícito sin depender del historial del navegador. Volver o salir no confirma ni borra el borrador. Si existe uno de otro compromiso, se explica y se exige confirmación antes de descartarlo y abrir el seleccionado. Los pagos repartidos conservan el detalle de origen para regresar desde una corrección. El origen de regreso y la cuenta desde la que sale dinero son conceptos separados.


Inicio permite descartar un pago pendiente sin entrar al flujo. Se muestra una card compacta con nombre del compromiso e importe, Retomar y Descartar. El descarte pide confirmar o conservar, usa la misma acción que la pantalla de recuperación y elimina solo ese borrador: no borra pagos confirmados ni altera saldos. Se protege contra un borrador diferente llegado desde otra pestaña. El guardado recuperable se activa al cambiar un dato o revisar el pago; abrirlo sin modificar valores no persiste ningún borrador. No se introduce caducidad ni borrado automático.


Política vigente de borradores de pago: los valores sugeridos al entrar son una vista provisional local y no se escriben en el almacenamiento. Solo un cambio efectivo o la acción Revisar pago los convierten en borrador recuperable. Foco/blur, introducir el mismo importe, abrir y volver, navegar entre selecciones sin editar o recargar no dejan avisos pendientes. Elegir otra deuda sin cambios no pide descartar. Si ya hay un borrador guardado, se conserva su protección y recuperación; no se borran automáticamente datos anteriores cuya intención no se puede inferir. El texto de la pantalla distingue vista provisional de borrador guardado.


Contraparte del compromiso y contexto del pago: la asociación se configura en Crear/Editar compromiso. Registrar un pago lee automáticamente esa asociación; no manda al catálogo genérico cuando falta. La card informa «No has asociado una contraparte» y ofrece asociar, o cambiar si existe. La acción abre únicamente un selector de asociación dentro del flujo, con Guardar/Cancelar/Volver al pago y conserva importe, origen, nota y reparto. Guardar modifica solo el compromiso seleccionado, no la contraparte compartida ni las cuotas o pagos. Crear contrapartes o editar sus datos compartidos permanece en Crear/Editar compromiso y en su catálogo. Copiar datos es una utilidad secundaria para el banco/billetera, no un paso necesario del registro. La revisión del pago identifica a quién se paga. En repartos, cada compromiso muestra su propia contraparte. Mientras se corrige un pago confirmado se bloquea cambiar la asociación para respetar la protección vigente de revisiones.


## Footer provisional y condiciones financieras

Se elimina de la app el bloque global repetido de cuentas, próximos aportes, reservado/libre y enlaces generales. Se sustituye por un footer de una línea: «Remindme · Datos de demostración». Las cuentas y sus cards permanecen en Mi dinero. En escritorio la composición financiera usa navegación lateral y contenido, sin dejar la antigua columna global vacía. El catálogo de componentes conserva su composición de muestra independiente.

Requisitos financieros implementados tras la autorización del 2026-12-07: condiciones del compromiso con tasa mensual o efectiva anual; inicio de vigencia con fecha de hoy por defecto; número de cuotas opcional cuando no se conoce; otros cargos plegados en el cálculo automático y sin seguro como campo protagonista; modal reutilizable para cambiar tasa/capital desde acciones secundarias. Cambiar condiciones no reescribe pagos anteriores. La simulación usa datos y supuestos explícitos y distingue cálculos estimados de datos confirmados por el banco.

Se incorpora un resumen informativo por compromiso: capital pendiente, capital abonado, intereses pagados, otros cargos si existen y total pagado. No es una cuenta de dinero adicional. Los importes pagados se obtienen de registros activos, sin contar dos veces correcciones; desgloses desconocidos se identifican como pendientes, no como interés cero. Solo la porción aplicada a capital reduce el capital pendiente. Un saldo informado como total adeudado no se convierte silenciosamente en capital si incluye intereses o cargos.

Ejemplo hipotético de crédito en pesos, un mes completo sin otros cargos: capital inicial $4.000.000, tasa 2 % mensual, interés del período $80.000; cuota $350.000, capital abonado $270.000 y capital restante $3.730.000. Si el banco confirma en cambio $300.000 de abono a capital, el capital restante es $3.700.000. La comparación entre banco y app debe usar el mismo concepto de saldo y la misma fecha. No se presenta ninguna de estas cifras como tasa real ofrecida por un banco.

## Contrato del cálculo local de intereses y ajustes

- Tasa efectiva mensual, o efectiva anual convertida con i mensual = (1 + i anual)^(1/12) - 1. El porcentaje se guarda como número, admite coma decimal en pantalla y hasta seis decimales. Vacío significa desconocido; cero significa tasa cero. Referencia de conversión: https://www.superfinanciera.gov.co/publicaciones/61554/consumidor-financieroinformacion-generalsimulador-de-conversion-de-tasas-de-interes-61554/.
- Estimación sobre capital con mes comercial 30/360, ajustando el último día de febrero al día 30. No es interés compuesto ni cálculo específico de todos los bancos. El inicio «Aplica desde» es la base inicial del cálculo sobre el capital registrado, con hoy por defecto; después se acumula solo desde el último cálculo, separando cambios de tasa por fecha. No se reconstruye la vida anterior del crédito ni se incluyen mora, nuevas compras o refinanciaciones automáticamente.
- Se separan cargos explícitos, se aplica el resto primero a intereses estimados pendientes y después a capital. Lo que no cubra los intereses se conserva como interés pendiente estimado; no se suma al capital ni vuelve a generarse por pagar otra vez el mismo día. Un abono extraordinario reduce capital sin pagar cuotas ni intereses, conservando los intereses devengados para el siguiente registro.
- Sin tasa conocida se descuenta provisionalmente del capital el pago menos cargos; el interés queda desconocido. Con tasa conocida se muestran capital e interés estimados. La vista previa y la confirmación utilizan el mismo cálculo. El desglose manual real y la opción de no reducir capital siguen disponibles. Los datos locales y pagos anteriores no se convierten retroactivamente.
- Ajustar tasa o verificar capital usa Modal compartido, disponible en detalle y pago. Escape/cancelar no guardan; guardar comprueba revisión. El selector propio permanece dentro del diálogo nativo. La fecha del ajuste no puede preceder al último pago/cálculo ni a la última condición. Un cambio en la misma fecha rige hacia adelante desde el cursor; las instantáneas del historial permanecen intactas. Una corrección de pago activa bloquea ajustes de condiciones.
- Verificar capital permite aumentarlo o reducirlo y marca ese capital como verificado. No mueve cuentas, no se interpreta como ingreso/pago, no confirma desgloses anteriores y no borra intereses estimados pendientes. Se registra como ajuste en el historial. El formulario general de edición no puede saltarse estas protecciones una vez existe historial financiero.
- «Cuota mensual · no sé cuántas faltan» reutiliza la recurrencia sin fin. La fecha inicial define el día mensual; la proyección se amplía sin presentar su suma como capital pendiente. Al liquidar el capital se dejan de generar cuotas proyectadas; cualquier interés estimado pendiente permanece visible por separado.
- El resumen suma solo pagos activos por id de compromiso, separa capital/intereses confirmados y estimados y marca los pagos sin desglose. Los ajustes no aumentan total pagado. Cada pago guarda su distribución para que cambios posteriores de tasa no alteren el resumen ni el historial; una corrección sustituye su efecto una sola vez.

Alcance: demostración local de fase 2. Sin autenticación, backend, Neon, migraciones ni integración con bancos. La comprobación física en iPhone y los flujos con backend real siguen diferenciados de la validación automática local.

## Tipos configurables y lenguaje de los compromisos · 2026-12-07

La corrección sustituye el selector de categorías fijas y el campo libre aislado por CommitmentTypePicker. Reutiliza SelectField, TextField, FormDisclosure y useDemoForm. El catálogo local commitmentTypes comienza vacío: el usuario crea sus etiquetas y puede reutilizarlas o cambiar el nombre. No se obliga a clasificar: Sin tipo es válido. Se vincula por typeId y se mantiene typeName para la presentación y compatibilidad con nombres anteriores. Guardar un tipo es independiente de confirmar un compromiso.

Editar el tipo actualiza sus etiquetas en compromisos y borradores asociados, conservando reglas, importes, programación, cuentas y pagos anteriores. La edición comprueba revisión, nombres no repetidos y hasta 50 caracteres. Si el editor del tipo está abierto, se pide guardarlo o cancelarlo antes de revisar el compromiso. Es metadato editable incluso si el compromiso ya tiene pagos; no permite cambiar las reglas financieras bloqueadas.

La pregunta «Qué debe hacer cada pago» explica funciones, no estilos o categorías de negocio: Reducir una deuda, Cubrir cuotas o aportes, Acumular dinero. Un tipo elegido no cambia estas reglas ni habilita intereses por su nombre. Los códigos internos bank/debt/chain/saving permanecen compatibles con datos e historial existentes; bank se presenta con la regla de reducir deuda y conserva sus intereses. Crear una deuda con intereses se hace mediante la casilla correspondiente, sin exigir que sea bancaria. Los nombres de compromisos anteriores y los datos ficticios existentes no se renombran automáticamente.

El recorrido de dinero recibido utiliza «Dinero recibido del compromiso» y «Compromiso del dinero recibido» en lugar de exigir saber qué significa una cadena. No cambia su efecto: aumenta la cuenta y no cubre aportes pendientes. El desglose del pago pregunta «Cómo se distribuye este pago» y ya no presupone un banco.

## Fase 3 parcial: movimientos incluidos en un saldo real · 2026-12-08

Se inicia modelo/contratos sin dar por aceptadas las últimas pantallas ni cerrar integración. El primer caso ejecutable evita volver a modificar una cuenta al registrar un ingreso/gasto anterior que el usuario confirma ya incluido en el saldo real. La opción permanece plegada en el formulario existente de Mi dinero y solo aparece para una fecha compatible con el último ajuste identificado de esa cuenta. Importe, cuenta, fecha o tipo modificados reinician la confirmación de inclusión.

Solo ajustes nuevos de cuenta incluyen balanceScope y accountId verificables. No se infiere una asociación por el nombre de una cuenta ni se alteran ajustes anteriores sin esa identificación. includedInAdjustmentId conserva el corte original del registro, aunque luego exista un ajuste nuevo. Los registros históricos incluidos tienen saldo antes=después y diferencia cero; su importe y categoría permanecen en el historial. No tocan compromisos ni reservas. No se concilian pagos/transferencias con esta opción.

Contrato, ejemplo y límites pendientes en docs/modelo/FASE-3.md. La propiedad por usuario y las transacciones se documentan como propuesta para servidor, no como garantías implementadas en el demo local.

## Pagos históricos: efectos separados · 2026-12-08

En Registrar pago, «Es un pago antiguo» permite declarar que el total ya estaba en el último saldo real identificado de la cuenta. En ese caso no se vuelve a descontar la cuenta ni se crea faltante, y sí se aplica el pago una vez a lo que todavía está pendiente en el compromiso según su modalidad. Funciona también con reparto; el total conserva un único enlace al corte. Cambiar origen, fecha, importe o reparto reinicia la declaración de inclusión, sin cerrar el bloque de opciones. La revisión muestra saldo de cuenta sin segundo descuento y aplicaciones al compromiso.

Consultar un pago activo con aplicaciones identificadas en el historial es una lectura separada, sin crear borrador nuevo por consultar, pago ni otra aplicación. Si el registro se hizo sin descontar cuentas, la consulta no inventa después una salida; asociar esa salida sigue pendiente de contrato. Se conserva cualquier borrador que el usuario ya hubiera editado antes de consultar.

«La deuda ya lo incluye, pero no veo el pago» abre una explicación sin confirmar. No se infiere de un capital actualizado qué cuotas se cubrieron ni qué parte fue interés. Esa distribución sigue siendo una decisión de negocio pendiente. Las correcciones de pagos incluidos en un saldo real se bloquean tanto en UI como en dominio para evitar deshacer automáticamente el saldo absoluto de cuenta; el pago y su vínculo quedan auditables.

## Preparación de Neon · 2026-12-10

El usuario autorizó avanzar con autonomía y crear un proyecto dedicado. Se creó Remindme con base `remindme` en la rama `development`, independiente del proyecto anterior. Las credenciales administrativas permanecen en `.env.local`, ignorado por Git. `npm run db:check` verifica la conexión con certificado TLS y una transacción de solo lectura. Las pantallas conservan el almacenamiento ficticio local; no se importaron esos datos ni se creó el esquema financiero. Antes de conectar pagos reales siguen pendientes el contrato SQL, un rol de ejecución limitado, autenticación y las garantías transaccionales del servidor. Decisión actualizada del usuario: el acceso será mediante Google para cualquier usuario admitido por su configuración OAuth, sin lista privada de correos en la app; la aceptación visual y las pruebas de usuario siguen diferenciadas de la validación técnica.

## Integración de Google y sesión · 2026-12-10

La aplicación admite Google sin restringir a un correo concreto. Mientras Google mantenga el cliente en Testing, su lista de usuarios de prueba limita el acceso; abrirlo al público requiere pasar la configuración de Google a producción cuando corresponda. La integración usa el SDK oficial de Neon, proxy para completar OAuth y validación de sesión en el layout del servidor. El cierre navega fuera del espacio y avisa a otras pestañas.

El contenido financiero sigue siendo ficticio y local: cada sesión usa una clave de almacenamiento separada por id de usuario, sin apropiarse ni importar la clave antigua del demo. Esto no equivale a propiedad SQL ni persistencia real. El modo demo sin sesión requiere REMINDME_MODE=demo explícito, mantiene la advertencia de datos ficticios y desactiva la API de Auth local. La app normal no se abre por faltar configuración.

## Orden de finalización autorizado · 2026-12-10

El usuario encarga completar el desarrollo con autonomía. El orden operativo vigente está en ROADMAP.md: cerrar contratos de fase 3, completar persistencia real/menú de cuenta en fase 4, retirar demo y mockups y completar el núcleo en fase 5, PWA y notificaciones como último bloque de desarrollo en fase 6, QA integrado completo al final en fase 7 y despliegue autorizado en fase 8. Las pruebas técnicas acompañan los cambios; no se exige QA manual del usuario para empezar cada entrega.

Los usuarios nuevos deben empezar vacíos. Los datos ficticios se reservan a fixtures de pruebas aisladas, sin semillas en la app ni importación automática de localStorage. La autorización de limpieza no abarca datos reales ni elimina la necesidad de preservar reglas, componentes activos y trazabilidad. El acceso para distintos usuarios y su aislamiento es parte del núcleo, no una ampliación posterior. La importación de datos personales sigue siendo una operación separada que exige origen y alcance autorizados.

## Primera persistencia SQL · 2026-12-10

Se aplicaron dos migraciones de cuentas/catálogos base en remindme/development, sin semillas, con RLS y rol remindme_runtime limitado. La API GET/POST /api/accounts exige sesión, obtiene propietario en servidor y guarda cuenta/revisión/auditoría/recibo en una transacción. Reintentos idénticos devuelven el resultado previo y cambios de contenido/revisión se rechazan; crear cuenta sigue siendo en cero y editar nombre/tipo no cambia saldo ni fecha. Validación de cuenta compartida con el dominio existente. Contrato monetario exacto en finance-contracts.ts y dominio SQL sin redondeo de centavos. Evidencia, archivos y límites en docs/validacion/fase-4/SQL-1.md. Las pantallas no consumen aún esta API y no se importó localStorage. Continúa el esquema/servicios de compromisos y operaciones; QA del usuario permanece al final.


## Núcleo SQL y producto vacío · 2026-12-10

Actualiza los checkpoints anteriores: la migración 003 y /api/finance conectan las pantallas autenticadas a PostgreSQL. Catálogos, compromisos/condiciones/cuotas, saldos/movimientos/pagos, correcciones permitidas, reservas y borradores pertenecen al usuario verificado. Se reutilizan las reglas existentes; el servidor recalcula contra el estado bloqueado y confirma una transacción con revisión, auditoría e idempotencia. El cliente no envía un saldo final a aceptar. Cambios de formularios/borrador no invalidan por sí solos una revisión financiera. Un fallo no muestra éxito ni cambia silenciosamente a datos ficticios.

Usuarios nuevos empiezan sin cuentas, categorías, tipos impuestos, compromisos, cuotas, registros ni saldo. Fixtures exclusivamente en tests/fixtures y arnés técnico; app real no consulta ni importa localStorage financiero. Se retiraron las exportaciones HTML de mockups por solicitud previa, manteniendo Panel, tema y pantallas reales. Avatar/inicial y menú de cuenta muestran nombre, correo y Cerrar sesión en móvil/escritorio. Mi dinero ofrece exportación JSON propia con dinero exacto e historial, sin formularios ni pagos pendientes.

El usuario confirma que la hoja y datos personales se cargarán más adelante. No se leyó ni importó esa hoja ni se borraron datos reales. La futura carga exige origen, mapeo, fechas de corte, vista previa y conciliación por separado. QA completo continúa al final; no se declara vuelta personal de Google ni aceptación física. Casos históricos abiertos siguen protegidos y documentados, PWA/avisos antes de QA y despliegue. Evidencia en docs/validacion/fase-4/SQL-2.md.


## Conciliación y precondición de sesión · 2026-12-11

Se avanzan fases 3–5 con transferencias históricas por cuenta, corrección del último pago incluido manteniendo saldo absoluto, antecedente informativo sin efectos para un pago ya contenido en los saldos y asociación tardía de una salida única a un pago sin cuenta. Son registros distintos: una salida enlazada no vuelve a abonar deuda; un antecedente no reconstruye capital/intereses ni cuotas. Las pruebas permanecen aisladas, sin cargar la hoja ni semillas del usuario.

La API financiera compara la identidad de la pestaña con la sesión real antes de escribir; tras cambio de sesión el proveedor retira datos anteriores. Ajustes accesible desde el menú y texto de persistencia SQL corregido. Calendario/preferencias recuperados desde SQL. Los avisos reales siguen para fase 6 y QA completo para el final.

Nuevo puente de desarrollo: https://ejemplo.trycloudflare.com, origen exacto permitido en Neon Auth; no altera el callback Google alojado en Neon. Se conserva localhost:3002. Falta definir/implementar compensación de correcciones posteriores sin reescribir otros pagos; sigue protegida, no se declara cerrada por estos avances. Evidencia vigente en docs/validacion/fase-4/SQL-3.md.


Guíame implementado como ayuda opcional por sección, usando Modal y configuración central de textos. No se abre sola ni exige compromisos: desde Inicio permite elegir llevar dinero, compromisos o ambos. Se conserva la card de Inicio. Se validan accesibilidad, foco/Escape y no overflow en móvil/escritorio; la aceptación física sigue para QA final.

## Alcance PWA antes de implementar · 2026-12-12

Definido en [PWA-CONEXION.md](docs/modelo/PWA-CONEXION.md): la primera PWA abre recuperación/ayuda pública sin red tras prepararse; consultar o modificar datos financieros requiere sesión verificada y servidor. No habrá caché financiera privada, base local o cola de pagos. Entradas aún no guardadas se conservan solo en memoria mientras la instancia viva; los borradores confirmados en SQL se recuperan y revalidan al reconectar. Cerrar abruptamente no garantiza guardar lo pendiente. Un envío sin respuesta se muestra como resultado incierto, no como pago fallido ni confirmado. Avisos genéricos, permisos explícitos y apertura con sesión. Solo definición documental: implementación PWA/push pendiente y QA completo al final; no se cambiaron código, DB, credenciales ni servicios externos.
