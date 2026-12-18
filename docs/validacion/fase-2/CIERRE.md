# Fase 2 · Cierre local

Fecha: 2026-12-04. Implementación con datos ficticios; pendiente la revisión del usuario en su dispositivo. Este informe reemplaza como referencia vigente el alcance del primer bloque.

## Pantallas y recorridos

| Ruta | Funciones disponibles |
| --- | --- |
| `/` | Inicio, compromisos fijados, próximas cuotas, saldo registrado, reservado y libre. |
| `/compromisos` | Listado de deudas, banco, cadenas, ahorro y tipos personalizados. |
| `/compromisos/nuevo` | Crear un compromiso con revisión antes de guardar. |
| `/compromisos/[id]` | Detalle, capital o acumulado/meta, cuotas, desembolso, contraparte, avisos e historial. |
| `/compromisos/[id]/editar` | Edición del compromiso; cuotas y modalidad protegidas si ya tiene pagos. |
| `/calendario` | Meses navegables, selección de día y agenda enlazada al compromiso actual. |
| `/pagos` | Pago individual o repartido; desglose independiente por deuda con intereses; revisión, saldo insuficiente, confirmación y corrección. |
| `/mi-dinero` | Cuentas, efectivo, saldo real, reservas y movimientos confirmados. |
| `/mi-dinero/movimiento` | Ingreso, salida, transferencia propia o desembolso de cadena, con revisión del efecto en saldos. |
| `/mi-dinero/cuentas` | Añadir bancos, billeteras o efectivo en $0 y luego ajustar su saldo real. |
| `/mi-dinero/categorias` | Categorías disponibles y creación de categorías propias. |
| `/reservas` | Repartir dinero libre sin pagar cuotas; liberar reservas o llevarlas a un pago repartido. |
| `/contrapartes` | Crear/editar datos de pago reutilizables; copiar sin registrar un pago. |
| `/ajustes` | Vencimiento e inactividad independientes, plazos editables, herencia y excepción por compromiso; sin envío real. |

## Reglas comprobadas

- Pago único, cuotas con fecha/importe propio y recurrencia mensual en varios días; fin opcional. Se puede omitir, mover o cambiar el importe de una ocurrencia. Las excepciones deben corresponder a fechas programadas.
- Días 29, 30 o 31 se ajustan al último día válido de cada mes. Una recurrencia sin fin proyecta 12 meses y se amplía para calendario/anticipos; no se declara una deuda infinita.
- Tipo visible y modalidad con intereses independientes: un préstamo personalizado puede tener capital, intereses y cargos. Los importes no inventan reducción de capital si falta desglose; un abono extraordinario exige confirmación y no cubre cuotas.
- Las deudas sin intereses aplican cuotas antiguas y futuras en orden. El ahorro aumenta acumulado y admite meta opcional. Los desembolsos de cadena se registran separados de los aportes pendientes.
- Un pago repartido tiene una sola salida y un registro con varias aplicaciones. Si una parte no es válida, no se aplica ninguna. Cuentas, efectivo y opción sin descuento están disponibles sin exigir ingresos previos.
- En saldo insuficiente se conserva el pago completo, se exige decidir y se muestra $0; la diferencia queda en historial sin descontarse de ingresos posteriores. Actualizar saldo real es un ajuste distinto de ingreso/gasto.
- Reservar mantiene el saldo de cuenta y las cuotas; reduce únicamente el libre. Confirmar un pago libera la reserva correspondiente y descuenta una vez. Una transferencia propia mueve dinero sin contarlo como gasto/ingreso.
- Borradores de pagos, compromisos, movimientos, reservas, contrapartes y preferencias conservados localmente; no confirman operaciones. La revisión de un pago muestra fecha y efecto actuales. Un cambio de revisión invalida la confirmación anterior.
- Una corrección conserva el original confirmado hasta aceptar; después queda como sustituido y se guarda el motivo y vínculo al reemplazo. No se destruye el historial ni se suman ambos efectos. Se bloquea la sustitución si hay cambios posteriores que pudieran sobrescribirse.
- Copiar datos y configurar avisos nunca registran pagos ni simulan envíos. Los pagos y movimientos usan identificadores para evitar duplicados en reintentos del recorrido local.

## Verificación técnica

Lint, tipos y compilación de producción correctos. La suite completa de 53 pruebas pasó después de implementar todos los recorridos principales. La ejecución posterior de 56 casos terminó con 55 correctos y una espera ambigua en la prueba entre pestañas: encontraba tanto el aviso del formulario como el título del movimiento en el historial. Se acotó ese selector, sin modificar el producto, y las 3 pruebas de seguridad pasaron: desglose bancario/abono extraordinario, ingreso en efectivo seguido de pago y ajuste desde otra pestaña. Los 56 casos quedan verificados entre esa ejecución general y la repetición enfocada; no se atribuye una ejecución única de 56 correctos.

Las pruebas de fase 2 recorren 390 y 1440 px; incluyen persistencia de borrador tras recarga, creación/edición, programación, excepciones, reparto, corrección, reservas, ingresos, gastos, categorías, transferencias, desembolsos, copia y preferencias. Axe no detectó infracciones en las ocho pantallas nuevas de creación, calendario, movimiento, reservas, contrapartes, ajustes, cuentas y categorías en móvil oscuro y escritorio claro. Se conserva la suite del sistema visual en claro/oscuro de 320 a 1920 px.

Revisión visual puntual de la selección de días en móvil y del calendario de escritorio mediante capturas locales ignoradas. Las pruebas exitosas no generan capturas automáticamente; no se versiona ninguna imagen de validación.

Durante la comprobación se corrigió que las partes adicionales arrastraban la revisión del borrador original: cada aplicación ahora conserva solo sus propios datos financieros. La prueba de corrección de un reparto cubre ese fallo. También se excluyeron las carpetas generadas del lint para evitar una carrera con la limpieza de resultados de Playwright. Una espera de la prueba entre pestañas se acotó al aviso del formulario, porque el mismo título también aparece legítimamente en el historial.

## Archivos y reutilización

- `src/app/(demo)/`: rutas de pantallas, en lugar de la antigua página de preparación `src/app/page.tsx`.
- `src/components/finance/`: composición compartida, formularios, borradores, historial, contrapartes y campos financieros por destino.
- `src/lib/demo-finance.ts`, `demo-operations.ts` y `demo-schedule.ts`: reglas locales únicas para importes, aplicaciones, movimientos, reservas y fechas.
- `src/components/ui/text-field.tsx`: reutiliza `Field`; `money-input.tsx` mantiene su API e impide enviar formularios con formato inválido. Se conservan `AppWorkspace`, navegación de vidrio, selector propio, botones, paneles y resúmenes.
- `tests/finance.spec.ts`, `phase-two.spec.ts`, `phase-two-safety.spec.ts` y `tests/helpers/demo.ts`: verificación funcional y ayudantes de navegador compartidos.
- `eslint.config.mjs`, `README.md`, `CONTEXTO.md`, `ROADMAP.md` y este informe: configuración de comprobaciones, estado y evidencia.

El tema sigue centralizado en Tailwind; no se añadieron dependencias, servicios ni una segunda paleta por pantalla.

## Límites y revisión manual

Todo vive en `localStorage` (`remindme.demo.v1`) del origen y navegador. La ampliación conserva los datos del primer bloque y añade los campos que faltaban, sin reiniciar sus saldos. Localhost y el túnel usan almacenamientos distintos. No hay sincronización entre dispositivos ni transacciones de servidor; eso corresponde a las fases posteriores.

La corrección directa se limita a pagos con revisión reversible y sin cambios posteriores; registros del primer bloque sin esa información se conservan. La edición de compromisos con pagos protege su programación y modalidad, y deja disponibles sus metadatos. El límite de importe de esta demostración es $10.000.000.000 por valor monetario. La recepción de notificaciones y la instalación PWA no forman parte de este cierre.

Revisión manual recomendada en iPhone físico:

1. Crear un ahorro recurrente con varios días y una excepción; revisar el calendario.
2. Registrar un ingreso, reservarlo entre dos compromisos y comprobar que las cuotas siguen pendientes.
3. Usar las reservas para un solo pago; verificar cuenta, cuotas y libre.
4. Corregir ese pago antes de otro movimiento; verificar original sustituido y un solo efecto.
5. Registrar un pago bancario, probar efectivo insuficiente y retomar un borrador tras cerrar/reabrir.

Las comprobaciones realizadas en móvil son emuladas. La implementación local no se presenta como aceptación del usuario ni preparación para producción. Las fases 3 a 6 siguen pendientes.

## Corrección de acceso por el puente

Se reprodujo mediante toques emulados sobre el puente público que `/sistema-visual` mantenía la pantalla del catálogo y solo cambiaba el resaltado del navbar. Esa entrada antigua ahora redirige a Inicio; el catálogo se conserva en `/componentes`, con un enlace explícito para abrir la aplicación. Los componentes y la navegación real no cambian de comportamiento.

Archivos: `src/app/sistema-visual/page.tsx`, `src/app/componentes/page.tsx`, `tests/design-system.spec.ts`, `tests/navigation-entry.spec.ts`, README y roadmap. Lint y compilación correctos; 28 pruebas del catálogo y del acceso/navegación correctas. Comprobación adicional en el puente público: entrada antigua → Inicio, toque Compromisos → listado con Crear compromiso, toque Mi dinero → pantalla con Recibí dinero. El servidor se dejó activo en el puerto 3000. Una página antigua ya abierta necesita recargarse una vez para recibir este cambio; no se borran sus datos locales.


## Formato COP en todos los campos monetarios

`formatMoneyInput` en `src/lib/money.ts` aplica una máscara de edición y devuelve centavos numéricos, validez y selección. `MoneyInput` centraliza su uso para todos los importes, preservando cursor, coma y ceros de centavos mientras se escribe. Su callback mantiene `number | null`: el texto `$ 85.000,50` se muestra con foco y el formulario guarda `8500050` centavos enteros. No se cambia el contrato de datos ni se convierten cuentas, referencias o días en moneda.

Archivos: helper, componente compartido, `tests/money-input.spec.ts`, README, roadmap y este informe. Se verificaron la cuota, acumulado/meta, recurrencia/excepciones, capital/intereses/cargos, movimientos, reservas y saldo real. Incluye edición en medio del importe, pegado inválido, límites de precisión, cero explícito, restauración de sugerido y borrado junto a separadores.

Resultado final posterior a este ajuste: **64 pruebas correctas en una ejecución completa**, lint, tipos y compilación correctos. Comprobación adicional mediante el puente público con móvil emulado: `$ 85.000,50` visible antes del blur y `8500050` de tipo `number` en el borrador. No se generaron capturas para esta comprobación. El servidor actualizado quedó activo en el puerto 3000.


## Configurador compacto de cuotas finitas

Se sustituye la creación de cuotas una a una por un panel con número de cuotas/vueltas, frecuencia, fecha inicial e importe base. Las frecuencias son semanal, cada 14 días, quincenal (dos días por mes) y mensual. El selector incluye cantidades comunes y otro número de 1 a 600. Los meses cortos conservan el día de referencia al volver a meses largos.

El panel se pliega al generar y deja un resumen con cantidad, primera/última fecha y total. El detalle completo permanece plegado en creación, revisión y consulta. Para importes diferentes se usa un solo editor de cuota o un rango, sin generar 32/64 formularios. Regenerar advierte antes de reemplazar los ajustes del borrador. Cambiar parámetros sin generarlos impide guardar una programación diferente de la revisada; la protección de compromisos con pagos se mantiene.

Archivos del flujo: `demo-installments.ts` (generación/validación), `demo-schedule.ts` (configuración opcional), `demo-finance.ts` y `demo-operations.ts` (recuperación y guardado), `installment-planner.tsx`, `installment-summary.tsx`, `commitment-editor.tsx` y el detalle del compromiso. `money.ts` conserva dos dígitos de centavos cuando no son cero: `50000050` centavos se muestra como `$ 500.000,50`. No se cambia la unidad monetaria ni se convierte el número de cuotas en moneda.

Siete pruebas enfocadas correctas, incluida generación de 24 cuotas quincenales y 64 semanales, importes por rango/individuales, recuperación de borrador, revisión/guardado, fechas bisiestas, límites y advertencia al regenerar. La suite completa de 71 pruebas pasó antes del afinado final que evita validar como enteros días de quincena inactivos en otra frecuencia; esa validación solo es relevante para la frecuencia quincenal. Comprobación pública en móvil emulado: 24 cuotas del 05/01/2027 al 20/12/2027, importe de `50000050` centavos, panel cerrado y un solo campo monetario de configuración, no 24 formularios. Axe sin infracciones en la revisión a 390 y 1440 px. Lint y compilación correctos.

Revisión manual: Crear compromiso → Cuotas programadas → 24 → Quincenal → fecha/importe → Generar. Para valores diferentes, pulsar «Definir valores diferentes» y usar el paso «Valores de tus cuotas», que se abre automáticamente. Confirmar y consultar el resumen plegado. No se generan capturas rutinarias ni se cambian saldos durante la configuración.

Después del afinado final de validación, las siete pruebas del configurador volvieron a pasar sobre la compilación final; incluye recuperar una configuración mensual sin exigir enteros en parámetros de otra frecuencia que no se usan en ese calendario. Tipos, lint y build correctos. Servidor actualizado dejado activo en el puerto 3000.


## Claridad al definir cuotas con valores diferentes

Se revisó la captura del usuario: el valor inicial, el botón de generar, una confirmación innecesaria y el editor plegado no dejaban claro dónde poner los valores distintos. Ahora el paso 1 se llama «Fechas y valor inicial»; al elegir valores diferentes, el botón «Definir valores diferentes» abre y enfoca directamente el paso 2, «Valores de tus cuotas».

El selector muestra número, valor y fecha de cada cuota. El importe a editar se llama «Valor de la cuota N». Se puede seleccionar «Varias cuotas a la vez» para asignar un valor a un grupo. La fecha queda en un control opcional y el resumen se muestra después del editor. «Listo con los valores» conserva los cambios en el borrador y cierra la edición para continuar con la revisión del compromiso.

La advertencia de rehacer queda limitada a cambios particulares de fecha/importe que se perderían. Elegir valores diferentes sobre cuotas ya preparadas abre la edición conservando los datos; cambiar de cantidad sobre cuotas uniformes no se trata como si hubiera valores personalizados que borrar. Los errores se muestran en el paso activo y se conserva la protección de compromisos con pagos.

Archivos: `installment-planner.tsx`, `demo-installments.ts` (detección de ajustes contra la generación anterior), `demo-operations.ts` (mensaje de preparación), `tests/installment-planner.spec.ts`, README y roadmap. Se reutilizan campo COP, selector y resumen; no cambia el contrato ni la unidad de los importes.

Verificación: 10 pruebas enfocadas y, después, **37 pruebas correctas** del configurador y flujos financieros sobre la compilación final, además de lint, tipos y build. Se reproduce a 390/1440 px la transición de cuotas uniformes a dos valores de $95.000 y $150.000, se confirma su guardado sin afectar saldos y se mantiene el aviso cuando realmente se perdería un ajuste. Comprobación adicional en el puente público con móvil emulado: «Valores de tus cuotas» abierto, campo de $95.000 visible y cero avisos de rehacer innecesarios. Revisión visual local en una captura ignorada; no se versiona.

Revisión manual: recargar el puente → valores diferentes → Definir valores diferentes → seleccionar cuota → escribir su valor → Listo con los valores → Revisar compromiso. Para un grupo, usar Varias cuotas a la vez. El servidor actualizado queda activo en el puerto 3000; no se borran datos existentes.


## Selección y cierre de desplegables con el dedo

Ajuste compartido de `SelectField`: opciones de al menos 48 px y texto de 16 px en pantallas pequeñas, lista con desplazamiento táctil y sin flechas que resten espacio en esa vista, altura máxima aplicada al menú completo y transición breve de opacidad sin desplazar las opciones.

Un fondo atenuado permite cerrar tocando fuera o sobre el área del campo. Ese toque no modifica el valor ni activa controles de la página. Se conservan Escape, navegación por teclado, foco de retorno, semántica de listbox, opciones deshabilitadas y fondo inerte mientras el menú está abierto. La zona de cierre se mantiene operable y se monta en un portal separado, sin envolver ni bloquear los portales de otros selectores; los contenidos cerrados desconectados no activan el aislamiento del fondo.

Archivos: `src/components/ui/select-field.tsx`, `tailwind.config.js` (animación), `tests/select-touch.spec.ts`, README y roadmap. La API `value`/`onValueChange` y los datos de los formularios se mantienen. Sin nuevas dependencias.

Verificación final: **78 pruebas correctas** en la suite completa, más lint, tipos y build. Las cuatro pruebas táctiles usan toques y arrastres mediante eventos del navegador, no clics de ratón: selección/cierre, cierre sobre navegación sin activarla, lista larga sin mover el fondo ni seleccionar por accidente, llegada a la opción 64, selección conservada, Escape y movimiento reducido. Axe sin infracciones en el menú comprobado. En el puente público se verificaron un menú de 320 px, opciones de 48 px y cierre con un toque fuera, conservando «12 cuotas» y restaurando la interacción del fondo.

Prueba manual recomendada en iPhone físico: recargar, abrir un desplegable, deslizar una lista larga, seleccionar una opción y volver a abrir para cerrarlo tocando fuera. Las verificaciones táctiles realizadas son emuladas; el servidor actualizado queda activo en el puerto 3000.

## Bloque de cuotas y valores por rangos

Separación visual del configurador de cuotas: fondo verde más oscuro sin bordes mediante el token semántico `inset` de Tailwind, con equivalente claro. El resumen compartido muestra importes distintos agrupados por rangos consecutivos; se ven hasta cuatro rangos y el resto se despliega, conservando el detalle completo de fechas. Los botones «Aplicar a estas cuotas» y «Listo con los valores» quedan en filas separadas, con 24 px de distancia y ancho completo en móvil. Diez pruebas del configurador correctas, lint y build con tipos correctos. Comprobación del puente a 390 y 1440 px: valores por rangos visibles, sin desbordamiento horizontal y separación de botones correcta. Tema oscuro local comprobado sin bordes. Servidor actualizado; sin push ni cambios en datos guardados.
Archivos: tailwind.config.js, installment-planner.tsx, installment-summary.tsx y tests/installment-planner.spec.ts. Prueba manual recomendada: abrir el borrador en el iPhone, configurar importes diferentes y cerrar el paso 2 para revisar los rangos en el resumen. Las comprobaciones móviles realizadas son emuladas.


## Corrección del recorrido de compromisos, intereses y contraparte

Se revisó el recorrido completo tras la observación del usuario. Las acciones de cuotas se agrupan al pie de su bloque y se identifican como cambios del borrador; la acción principal «Revisar compromiso» está al final del formulario. Se ordenan cuatro secciones: datos, cuotas/intereses, a quién pagas, avisos/revisión.

Se añade `plannedBreakdown` opcional con capital, intereses y cargos en centavos numéricos por cuota. El editor permite todas las cuotas o un rango (incluida una sola), admite desglose desconocido y valida que sume el importe total. Las cuotas con distintos desgloses se distinguen en el resumen, incluso si su total coincide. La regeneración advierte de la pérdida de desgloses. Al quitar intereses se limpian los desgloses del borrador. Para recurrencias se usa el desglose habitual; las excepciones de otro importe quedan pendientes. Los datos anteriores siguen siendo compatibles, y los nuevos desgloses confirmados se validan al restaurar el almacenamiento.

La contraparte se selecciona, crea y edita dentro del compromiso con los campos y servicio reutilizados por su catálogo. El borrador de edición se recupera al recargar, su guardado es explícito y separado de la confirmación del compromiso, y debe guardarse o cancelarse antes de revisar. Se explica que editar una contraparte compartida actualiza sus usos. La revisión muestra a quién se pagará y la referencia de pago.

El pago mantiene el desglose real separado del previsto. Se muestra la referencia de la siguiente cuota y solo se copia con una acción explícita cuando el importe corresponde a esa cuota completa sin abonos previos. El usuario puede modificar los valores reales antes de confirmar. Se conserva el bloqueo de cambios financieros sobre compromisos con pagos.

Archivos tocados en esta corrección:
- `src/components/finance/commitment-editor.tsx`
- `src/components/finance/installment-planner.tsx`
- `src/components/finance/installment-summary.tsx`
- `src/components/finance/installment-breakdown-editor.tsx` (nuevo)
- `src/components/finance/counterpart-picker.tsx` (nuevo)
- `src/components/finance/counterpart-fields.tsx` (nuevo, compartido)
- `src/components/finance/payment-part-fields.tsx`
- `src/app/(demo)/contrapartes/page.tsx`
- `src/lib/demo-finance.ts`
- `src/lib/demo-installments.ts`
- `src/lib/demo-operations.ts`
- `src/lib/demo-schedule.ts`
- `tests/commitment-completion.spec.ts` (nuevo)
- `ROADMAP.md`, `CONTEXTO.md` y este reporte.

Validación final: **82 pruebas correctas** en la suite completa, lint y build con tipos correctos. Los cuatro casos nuevos cubren el recorrido completo a 390 y 1440 px, recuperación del borrador y edición de contraparte, revisión/confirmación sin movimientos financieros, referencia explícita al pagar, suma y campos incompletos, compatibilidad con datos anteriores, protección de cuotas pagadas y recurrencia con excepción. En el puente público se comprobaron las cuatro secciones, ausencia de desbordamiento horizontal y Axe sin infracciones WCAG A/AA en móvil oscuro con los campos de intereses y contraparte abiertos. Se inspeccionó una captura local del editor de desglose por necesidad de revisión visual; está ignorada y no se versiona. Servidor 3000 actualizado; túnel conservado. Sin commit ni push.

Prueba manual pendiente en iPhone: recargar el puente, abrir un compromiso nuevo, activar intereses, definir cuota y desglose, cambiar una cuota o rango, crear contraparte ahí mismo, revisar al final y volver a los datos. Confirmar que el recorrido se entiende y que no hay controles tapados al desplazarse. Esta aceptación permanece abierta en el roadmap.


## Cards reutilizables y formularios de administración plegables

La referencia visual es el panel del saldo de Inicio. Se amplía `Panel` con variantes `hero` (degradado original, animación y esquinas conservadas), `content` (luz suave) y `list` (superficie discreta sin brillo ni animación repetida). El nuevo degradado suave se centraliza en Tailwind. Se reutiliza la base en contrapartes, listado de compromisos y cuentas de Mi dinero; las listas compactas de Inicio y categorías siguen siendo listas, para evitar saturación visual. Los paneles de contenido/listado no recortan el foco de sus controles.

Se incorpora `FormDisclosure` compartido para administración: primero los registros guardados, formulario cerrado al entrar, apertura con foco al crear/editar, cierre y devolución de foco al guardar/cancelar. Se aplica a Contrapartes, Cuentas y Categorías. Plegar o recargar conserva el borrador de contraparte; cancelar explícitamente lo limpia sin modificar registros guardados. Los avisos de éxito quedan visibles fuera del formulario plegado. No se ocultan formularios dedicados de compromiso nuevo ni movimientos. El enlace «Añadir cuenta» abre `/mi-dinero/cuentas?crear=1`, respetando la intención directa de creación.

Archivos de esta entrega: `src/components/ui/panel.tsx`, `src/components/ui/form-disclosure.tsx` (nuevo), `tailwind.config.js`, `src/components/finance/counterpart-card.tsx`, `src/components/finance/commitment-list.tsx`, `src/app/(demo)/contrapartes/page.tsx`, `src/app/(demo)/mi-dinero/page.tsx`, `src/app/(demo)/mi-dinero/cuentas/page.tsx`, `src/app/(demo)/mi-dinero/categorias/page.tsx`, `tests/administration-cards.spec.ts` (nuevo), `tests/phase-two.spec.ts`, `AGENTS.md`, `CONTEXTO.md`, `ROADMAP.md` y este reporte. Las reglas de reutilización se documentan en AGENTS para cambios futuros.

Validación: 26 pruebas de administración, compromisos y fase 2 correctas; 59 pruebas restantes de componentes, pagos, importes, cuotas, navegación y selectores correctas (85 casos entre ambas tandas). Tras el ajuste final de acceso directo a crear cuenta se repitieron las tres pruebas de administración, todas correctas, y se ejecutaron lint y build con tipos correctos. Estas tres pruebas cubren 390/1440 px, creación/edición/cancelación, foco, borrador recuperado, cierre al guardar y diferencia entre administración y alta directa. No se atribuye otra ejecución completa tras ese último ajuste.

Comprobación del puente en móvil oscuro de 390 px y de localhost en escritorio oscuro de 1440 px: Contrapartes empieza plegado, Contrapartes y Compromisos sin desbordamiento horizontal y sin infracciones Axe WCAG A/AA. Se verificó en CSS servido que el panel principal conserva el degradado de 45 %/13 % y las esquinas 8 px/39 px. Se inspeccionaron dos capturas locales necesarias para esta revisión visual; están ignoradas y no se versionan. Servidor 3000 actualizado, túnel conservado. Sin commit ni push.

Prueba recomendada en iPhone: recargar Inicio y comprobar su card, abrir Compromisos y Contrapartes, desplegar Crear, plegar/reabrir, editar una card y cancelar/guardar. Verificar que el nivel de protagonismo de las cards es el esperado. La aceptación de estas variantes en el dispositivo sigue pendiente.


## Fichas de fecha y conector de próximos pagos

Se recupera el detalle visual de la propuesta original: ficha con mes abreviado y día, fondo verde sutil, esquinas del lenguaje actual y una línea vertical tenue entre fechas consecutivas del mismo grupo. La línea termina antes de otro grupo o de un registro sin cuotas pendientes. No se altera el orden de los compromisos ni se conectan cards separadas. Se añade la misma ficha a la próxima cuota de las cards de Compromisos, conservando sus datos y acciones.

Se reutilizan `DueItem` y `CommitmentList`. Se agrega `DateBadge`, con elemento `time`, fecha ISO, etiqueta completa accesible y formato del mes en es-CO con UTC. El año se mantiene en el texto completo de la fila. Medidas de ficha, conector y tipografía centralizadas en Tailwind; colores existentes del tema. El catálogo muestra también la ficha. Se conserva la API anterior de DueItem para usos sin fecha ISO.

Archivos: `src/components/ui/date-badge.tsx` (nuevo), `src/components/ui/due-item.tsx`, `src/components/finance/commitment-list.tsx`, `src/components/design-system/component-preview.tsx`, `tailwind.config.js`, `ROADMAP.md`, `CONTEXTO.md` y este reporte.

Verificación: 36 pruebas existentes correctas (componentes, finanzas y navegación), lint y build con comprobación de tipos correctos. No se agregan pruebas que reproduzcan clases CSS para este cambio visual. Inicio y Compromisos comprobados a 320/390/1440 px sin desbordamiento horizontal; Axe WCAG A/AA sin infracciones en Inicio oscuro a esos tamaños. En el puente se verificaron las fichas de 5 y 12 de diciembre de 2026, el conector entre ambas y la ausencia de línea después de la última. Una captura local del grupo se inspeccionó para comprobar alineación; se mantiene ignorada. Servidor 3000 actualizado y puente conservado. Sin commit ni push.

Prueba manual recomendada: recargar Inicio en iPhone, bajar a los próximos pagos y comprobar las fechas conectadas, tocar un importe para entrar al pago y consultar las fichas de Compromisos. La aceptación física sigue pendiente.


## Orientación, acciones de Mi dinero y cuentas configurables

Se acota a TextField el tamaño móvil de 16 px, incluido iPhone horizontal, sin sobrescribir la tipografía grande de MoneyInput ni bloquear el zoom manual. FormDisclosure conserva foco sin scroll y en dispositivos táctiles enfoca el resumen en lugar del input para no abrir el teclado automáticamente. El planificador ya no fuerza scrollIntoView al inicio. El helper compartido useViewScroll lleva las rutas y pasos principales de revisión al inicio; no se dispara al editar valores ni abrir desplegables.

Mi dinero deja visibles recibir dinero y registrar salida; transferencias, apartados y administración quedan bajo «Más opciones». Se explica que apartar reduce lo libre para otros gastos sin sacar dinero de la cuenta ni pagar cuotas; el resumen local solo aparece cuando hay dinero apartado. El bloque global compartido queda como está.

Las cuentas tienen nombre libre y tipo banco/billetera/efectivo. saveAccount crea en cero o edita nombre/tipo conservando identidad, saldo, fecha de conciliación e historial. Los borradores por cuenta son independientes y cancelar no modifica lo guardado. Los datos locales anteriores admiten tipo ausente, sin inferirlo del nombre. La ficha de fecha va arriba a la izquierda de la card de compromiso; se elimina la repetición visual de la fecha y se identifica el importe como «Próxima cuota».

Roadmap y contexto reflejan el cierre como prototipo funcional y revisión visual progresiva. La aceptación financiera completa se traslada a la integración real; calendario, avisos y ajustes quedan aplazados para revisión funcional. CONTEXTO.md contiene la propuesta pendiente del bloque contextual: asuntos accionables en Inicio, pendientes de la selección en Compromisos y movimientos recientes en Mi dinero, sin duplicar saldos. No se implementa ese reemplazo.

Archivos de esta entrega:
- src/components/ui/text-field.tsx y form-disclosure.tsx.
- src/components/finance/use-view-scroll.ts (nuevo), finance-workspace.tsx, installment-planner.tsx, payment-flow.tsx, commitment-editor.tsx, movement-form.tsx y commitment-list.tsx.
- src/app/(demo)/mi-dinero/page.tsx, mi-dinero/cuentas/page.tsx y reservas/page.tsx.
- src/lib/demo-finance.ts y demo-operations.ts.
- tests/money-usability.spec.ts (nuevo), administration-cards.spec.ts, money-input.spec.ts y phase-two-safety.spec.ts.
- ROADMAP.md, CONTEXTO.md y este reporte.

Validación final: **89 pruebas correctas en una ejecución completa**, lint y build con tipos correctos. Se detectó y corrigió durante la regresión una regla compartida de fuente que reducía el tamaño del importe, y se actualizaron dos selectores que asumían que el primer desplegable era el editor de saldo. Los nuevos casos cubren tipo/nombre/cancelación de cuentas, saldo e identidad intactos, compatibilidad con cuentas anteriores, nombres duplicados/tipos inválidos, acciones secundarias plegadas, foco táctil, posición estable al desplegar, nuevas pantallas desde arriba y fecha sin repetición.

Puente comprobado en móvil oscuro emulado: Mi dinero y Compromisos sin desbordamientos ni infracciones Axe WCAG A/AA, acciones secundarias plegadas inicialmente, input normal de 16 px en vertical y a 844 px en horizontal, sin foco automático en input, e importe de 30 px. Se inspeccionaron dos capturas locales necesarias para esta revisión visual; están ignoradas. Servidor 3000 actualizado y túnel conservado. Sin commit ni push.

Pendiente únicamente de comprobación visual en iPhone físico: alternar secciones, abrir Más opciones y un formulario, tocar un campo y comprobar teclado/zoom y orientación. La emulación no confirma Safari físico. No se pide repetir los flujos financieros completos ahora.


## Selección directa de pagos, filas pulsables y controles de regreso

Causa encontrada: el enlace llevaba el compromiso a `/pagos`, pero la pantalla solo lo colocaba primero en el selector. Se corrige la entrada con id válido y sin borrador: prepara el borrador y abre directamente los datos del compromiso. Entrar sin id conserva el selector general. Un borrador previo de otra deuda no se sustituye automáticamente; se muestra el conflicto y se exige confirmar su descarte para cambiar. Volver a elegir conserva el importe y permite retomar el mismo borrador.

DueItem es un único botón nativo que abarca texto, fecha e importe, sin controles interactivos anidados. BackControl reutilizable ofrece destinos internos explícitos o regreso al paso anterior, al comienzo del contenido. Se mueve el regreso de revisión al principio en pagos, compromisos, movimientos y apartados. Selección, borrador recuperado, edición y resultado del pago también incluyen regreso. Se conservan los orígenes de Inicio, lista/detalle de compromiso, Mi dinero y apartados. Los enlaces siguen siendo válidos tras recargar o abrir directamente, sin depender de router.back. El regreso de una corrección de pago repartido conserva el detalle concreto desde cuyo historial se abrió, aunque no sea el compromiso principal del pago. No se modifican reglas de aplicación de pagos ni saldos.

Archivos:
- src/components/ui/due-item.tsx y back-control.tsx (nuevo).
- src/lib/payment-navigation.ts (nuevo).
- src/components/finance/payment-flow.tsx, commitment-list.tsx, commitment-editor.tsx, movement-form.tsx y history-list.tsx.
- src/app/(demo)/pagos/page.tsx, compromisos/[id]/page.tsx y reservas/page.tsx.
- tests/payment-navigation.spec.ts (nuevo), finance.spec.ts, phase-two-safety.spec.ts, money-input.spec.ts y commitment-completion.spec.ts.
- ROADMAP.md, CONTEXTO.md y este reporte.

Verificación final: **95 pruebas correctas en una ejecución completa**, lint y build con tipos correctos. Los seis casos nuevos cubren destinos internos seguros, toda la fila y regreso arriba a 390/1440 px, selección directa sin lista adicional, vuelta a datos con importe conservado, vuelta a selección, confirmación de cambio de deuda, conflicto con otro borrador, recarga y corrección repartida desde un compromiso secundario. Se actualizan las pruebas anteriores de entrada directa que todavía pulsaban la selección redundante eliminada.

En el puente se hicieron toques emulados de iPhone sobre nombre, fecha e importe de Cadena grande: abren directamente su pago, no muestran el selector, el regreso aparece sobre el título y no hay desbordamiento. Axe sin infracciones WCAG A/AA en la vista comprobada. Se confirmó mediante espera de navegación el regreso a Inicio conservando el borrador. Se inspeccionó una captura local del regreso superior; está ignorada y no se versiona. Servidor 3000 actualizado y túnel conservado. Sin commit ni push.

Prueba visual pendiente en iPhone físico: recargar Inicio, tocar las letras de un compromiso, comprobar que solo aparece su pago y usar el regreso superior. Si se entra por Registrar un pago sin deuda, elegir una y usar «Volver a elegir compromiso». No se solicita repetir todos los flujos financieros.


## Descartar el borrador desde Inicio

El aviso anterior solo ofrecía Retomar. Se cambia por Panel en variante de listado, con texto más compacto, compromiso e importe del borrador y dos acciones visibles: retomar o descartar desde Inicio. Se extraen PaymentDraftActions y discardPaymentDraft para reutilizar el mismo descarte en Inicio y en la recuperación del pago. La confirmación permite conservar los datos; cancelar restaura el foco al disparador y confirmar desde Inicio lo lleva a Registrar un pago. El id esperado protege un borrador distinto y el descarte mantiene cuentas, compromisos, reservas, registros y revisión financiera. Se conserva el guardado recuperable al entrar al pago y no se introduce borrado automático.

Archivos: src/app/(demo)/page.tsx, src/components/finance/payment-draft-actions.tsx (nuevo), src/components/finance/payment-flow.tsx, src/lib/demo-operations.ts, tests/payment-draft-discard.spec.ts (nuevo), ROADMAP.md, CONTEXTO.md y este reporte.

Validación: 22 pruebas enfocadas correctas de descarte, navegación, pagos y seguridad, lint y build con tipos correctos. Tres casos nuevos cubren helper y protección de otro id, cancelación y confirmación desde Inicio a 390/1440 px, foco de regreso, persistencia tras recarga y selección posterior de otra deuda sin conflicto antiguo. En el puente con móvil oscuro emulado se confirmó la card, Axe A/AA sin infracciones, ausencia de desbordamiento y borrador null después de descartarlo, conservando cero registros y saldo bancario de ejemplo de $1.700.000. Se inspeccionó una captura local para comprobar el tamaño y la visibilidad de las acciones; está ignorada. Servidor actualizado y puente conservado. No se atribuye una ejecución completa de toda la suite en este ajuste. Sin commit ni push.

Prueba visual pendiente en iPhone: recargar Inicio y usar Descartar borrador → Sí, descartar, sin entrar a Registrar un pago. También se puede conservar al cancelar.


## No guardar borradores por abrir un pago

Esta corrección sustituye la política anterior de persistir al entrar. Se identificó la escritura automática en la apertura del pago como causa del aviso falso de Inicio. PaymentFlow ahora prepara los valores sugeridos solo en estado local, reutilizando newDraft. El primer cambio efectivo persiste mediante persistPaymentDraft, que compara el borrador esperado con el actual para impedir sobrescrituras entre pestañas. Revisar pago también persiste explícitamente, permitiendo pagar el importe sugerido sin teclear. Foco/blur o introducir el mismo valor no guardan nada. Volver, recargar o elegir otra deuda sin editar tampoco crean borradores ni requieren descarte.

Se conserva la recuperación de datos editados, las correcciones y repartos iniciados explícitamente y los borradores anteriores. No se elimina automáticamente un borrador antiguo, porque no puede distinguirse con seguridad si fue creado por navegación o contenía intención del usuario. Tras confirmar el descarte de un borrador para cambiar a otra deuda, la nueva vista vuelve a ser provisional hasta modificar o revisar. Los textos diferencian valores sugeridos y borrador guardado.

Archivos: src/components/finance/payment-flow.tsx, src/lib/demo-operations.ts, tests/payment-draft-lifecycle.spec.ts (nuevo), tests/payment-navigation.spec.ts, ROADMAP.md, CONTEXTO.md y este reporte.

Validación final: **103 pruebas correctas en una ejecución completa**, lint y build con tipos correctos. Cinco casos nuevos comprueban apertura directa a 390/1440 px, foco/blur y mismo valor sin persistencia, recarga sin aviso de recuperación, vuelta a Inicio sin card pendiente, selección general entre deudas sin descarte, revisión del sugerido que sí persiste sin registrar el pago y protección frente a borradores concurrentes. Se ajusta la prueba de cambio de deuda para comprobar que la selección nueva aún no se guarda.

Puente móvil oscuro emulado: al abrir y volver, draft null y cero cards de pago sin terminar; al cambiar el importe a $125.000 se guarda amountCents 12500000. Servidor 3000 actualizado y túnel conservado. No se generaron nuevas capturas para esta corrección de comportamiento. Sin commit ni push.

Prueba visual pendiente en el iPhone: descartar una vez el borrador anterior si sigue presente, abrir un compromiso y volver sin editar; no debe aparecer el aviso. Modificar un importe sí debe conservarlo para después. No se solicita repetir los flujos financieros completos.


## Contraparte asociada al compromiso y edición contextual desde el pago

Se elimina el enlace genérico «Gestionar contrapartes y datos de pago» de la card sin asociación. CounterpartCard informa de la ausencia y admite acciones del contexto. En el pago se muestra automáticamente la contraparte actual del compromiso, con Asociar/Cambiar como acción secundaria. Copiar datos se presenta como utilidad para el banco/billetera y no como parte obligatoria del registro ni como contenido para la nota.

La acción abre CommitmentCounterpartEditor dentro del mismo PaymentFlow, sin navegar al catálogo ni desmontar el estado del pago. Reutiliza CounterpartPicker en modo de selección de asociación: crear o editar datos compartidos permanece disponible en Crear/Editar compromiso y no se mezcla con este paso. Guardar cambia solo counterpartId del compromiso elegido mediante associateCounterpart; cancelar/volver descarta la selección local. Ambas acciones regresan al pago conservando importe, origen, nota y reparto. La revisión identifica a quién se paga. Cada compromiso de un reparto muestra su propia asociación.

El helper valida compromiso y contraparte disponibles, compara la asociación esperada para evitar sobrescribir otro cambio y conserva referencias de cuentas, pagos, cuotas, reservas y borrador. Un cambio real incrementa la revisión de estado; el pago se revisa con la nueva revisión antes de confirmar. Si hay una corrección activa de un pago confirmado, la acción de cambiar asociación queda bloqueada con explicación: debe terminarse o descartarse esa corrección primero, conservando la protección vigente del historial.

Archivos: src/components/finance/counterpart-card.tsx, counterpart-picker.tsx, commitment-counterpart-editor.tsx (nuevo), payment-flow.tsx; src/lib/demo-operations.ts; tests/payment-counterpart.spec.ts (nuevo); ROADMAP.md, CONTEXTO.md y este reporte.

Validación final: **108 pruebas correctas en una ejecución completa**, lint y build con tipos correctos. Los cinco casos nuevos cubren dominio/concurrencia/historial, guardar y cancelar a 390/1440 px con datos de pago intactos, asociación sin crear borrador vacío y separación de contrapartes en un reparto. Las pruebas anteriores de creación/edición de contraparte y copia siguen correctas.

En el puente móvil oscuro emulado se comprobó la selección y el regreso a la misma URL del pago, asociación guardada en el compromiso, importe sugerido de $500.000 conservado, draft null, cero registros y saldo bancario de ejemplo de $1.700.000 intacto. Axe WCAG A/AA sin infracciones tanto en la asociación como al volver al pago, y sin desbordamientos. Una captura local del selector se inspeccionó para revisar el formulario; está ignorada y no se versiona. Servidor 3000 actualizado y túnel conservado. Sin commit ni push.

Prueba visual pendiente en iPhone físico: abrir Datos de pago, asociar/cambiar, guardar o cancelar y comprobar el regreso. Los campos escritos se conservan. No se solicita repetir los flujos financieros completos.
# Footer provisional y simplificación del espacio global

Se retira del espacio global el resumen repetido de cuentas, próximos pagos, reservas y enlaces. Se muestra únicamente «Remindme · Datos de demostración». El espacio financiero usa dos columnas en escritorio (navegación y contenido); el catálogo conserva su columna secundaria. La navegación móvil y su espacio inferior se mantienen.

Al retirar el bloque se detectó una interferencia entre los contadores compartidos de aria-hidden y el aislamiento inert del selector. SelectField ahora utiliza un helper independiente que restaura el estado inert anterior y permite selecciones consecutivas sin bloquear la página. Se añadió una prueba táctil de regresión. Dos selectores de pruebas se precisaron para el footer directo y para distinguir el aviso funcional del anunciador de rutas de Next.

Archivos de este ajuste: src/components/ui/app-workspace.tsx, src/components/finance/finance-workspace.tsx, src/components/ui/select-field.tsx, src/lib/inert-outside.ts, tailwind.config.js, tests/finance.spec.ts, tests/select-touch.spec.ts, tests/installment-planner.spec.ts, ROADMAP.md, CONTEXTO.md y este reporte.

Validación: build, lint y typecheck correctos. Ejecución completa: 108 casos correctos y uno fallido por selector ambiguo de alert; tras precisar el selector, ese caso pasó en ejecución enfocada. Los 109 casos quedaron comprobados entre ambas ejecuciones, sin atribuir una segunda ejecución completa. Revisión de Inicio, Compromisos y Mi dinero a 390/1440 px: footer breve, sin bloque global, sin desbordamiento horizontal ni infracciones automáticas Axe A/AA. Captura de escritorio inspeccionada e ignorada por Git. Servidor actualizado en localhost:3002; puente conservado. Sin commit ni push.

Las condiciones de interés, el cálculo automático y el resumen de capital/intereses por compromiso siguen pendientes según ROADMAP.md; este ajuste no modifica cálculos de pagos ni saldos.

## Intereses y capital implementados · 2026-12-07

Este bloque resuelve los pendientes financieros indicados en el cierre del footer. El editor admite tasa efectiva mensual o anual y fecha inicial con hoy por defecto. La recurrencia mensual ofrece «no sé cuántas faltan» sin exigir cantidad ni fecha final. Los pagos nuevos con intereses usan cálculo automático estimado; conserva el desglose real manual, los abonos extraordinarios y la modalidad anterior sin reducción de capital.

El cálculo comparte un helper de dominio entre edición, revisión y confirmación: tasa anual convertida a mensual equivalente, mes comercial 30/360, cargos separados y sin capitalización del interés pendiente. Solo capital reduce capital. Se conservan intereses pendientes en pagos parciales y se evita cobrarlos de nuevo al registrar otro pago el mismo día. Sin tasa, el descuento de capital es provisional y el interés se mantiene desconocido. El historial guarda instantáneas del desglose; el resumen separa confirmado/estimado/pendiente y excluye pagos sustituidos y ajustes.

Modal es un componente genérico reutilizable. La edición financiera pasa sus campos por propiedades/composición y se invoca desde detalle, pago y verificación posterior. El diálogo nativo aísla el fondo y recupera el foco. SelectField acepta el contenedor del modal para conservar sus menús en la capa superior. Escape/cancelar no guardan. Los ajustes validan revisión, fechas e historial y se bloquean mientras se corrige un pago. Verificar capital admite aumentos/reducciones sin mover cuentas ni sumarse a lo pagado. El editor general no puede reemplazar condiciones con historial financiero.

Archivos modificados en este alcance:

- Dominio: src/lib/demo-finance.ts, demo-operations.ts y demo-schedule.ts. Nuevos commitment-interest.ts y finance-validation.ts; este último extrae las validaciones existentes sin cambiar sus contratos ni duplicarlas.
- UI: src/components/finance/commitment-editor.tsx, payment-flow.tsx y payment-part-fields.tsx; nuevos interest-rate-fields.tsx, commitment-finance-adjustment.tsx, commitment-finance-summary.tsx y payment-interest-estimate.tsx.
- Componentes compartidos: nuevos src/components/ui/modal.tsx y portal-container.ts; adaptación de select-field.tsx y tokens de tamaño en tailwind.config.js.
- Pantalla: src/app/(demo)/compromisos/[id]/page.tsx.
- Pruebas: nuevo tests/commitment-interest.spec.ts; expectativas explícitas actualizadas en finance.spec.ts, phase-two.spec.ts y commitment-completion.spec.ts para conservar la cobertura del modo pendiente antiguo y comprobar el nuevo predeterminado.
- Documentación: ROADMAP.md, CONTEXTO.md y este reporte.

Validación final: **122 pruebas correctas en una ejecución completa**, lint, build con tipos y typecheck correctos. Los 13 casos nuevos cubren el ejemplo $4.000.000 / 2 % mensual / cuota $350.000 → $270.000 de capital y $80.000 de intereses, conversión E. A., tasa cero/desconocida, pagos parciales, fin de mes, cargos, abonos extraordinarios, tasas por fecha, ajustes/concurrencia, correcciones, reparto, restauración y datos corruptos, límites y cierre de proyección. Las pruebas de UI a 390/1440 px cubren creación sin cantidad, porcentaje con coma, fecha inicial hoy, selección dentro del modal, Escape con foco restaurado y sin persistir, cambio de tasa, pago, verificación de capital e historial conservado. Axe A/AA sin infracciones en modal y resumen; sin desbordamiento horizontal.

Puente actualizado en localhost:3002. Comprobación pública con móvil táctil oscuro emulado: HTTP 200, selector E. A. dentro del modal operable, cancelar lo cierra, main.inert false, sin overflow y sin crear borrador de pago. Una captura del modal se inspeccionó visualmente; está ignorada por Git. Revisión explícita de texto visible sin mojibake y git diff --check sin errores. Sin commit ni push.

Comprobación visual breve pendiente en iPhone físico: abrir un compromiso, tocar el lápiz de la tasa y verificar que el modal/teclado se ve cómodo; registrar solo datos ficticios durante esta fase. No se solicita repetir todos los recorridos. Los cálculos siguen identificados como estimaciones locales: no incluyen automáticamente mora, nuevas compras, refinanciación ni reglas específicas de cada banco. La integración y validación completa contra backend/banco permanecen en fases posteriores.

## Corrección: tipos propios y reglas del pago separadas · 2026-12-07

Se corrige la presentación de categorías fijas. El tipo ya no es un selector de Cadena/Banco/Deuda/Ahorro con un nombre libre secundario. CommitmentTypePicker permite crear, reutilizar y editar un catálogo vacío inicialmente, o dejar Sin tipo. Reutiliza SelectField, TextField, FormDisclosure y useDemoForm. Los cambios pendientes de tipo se conservan y deben guardarse o cancelarse antes de revisar el compromiso. Renombrar actualiza etiquetas por id sin cambiar reglas, importes, programación ni pagos; comprueba revisión y duplicados.

La pregunta «Qué debe hacer cada pago» describe funciones separadas de los tipos: reducir deuda, cubrir cuotas/aportes o acumular dinero. Los intereses se habilitan explícitamente para una deuda. Los códigos anteriores siguen compatibles internamente; no se renombran compromisos existentes ni se modifica su cálculo. Nombres libres anteriores siguen visibles sin exigir migración manual. El flujo de dinero recibido y la pregunta del desglose ya no requieren conocer «cadena» ni presuponen un banco.

Archivos de este ajuste: nuevo src/components/finance/commitment-type-picker.tsx; src/components/finance/commitment-editor.tsx, payment-part-fields.tsx y movement-form.tsx; src/app/(demo)/compromisos/[id]/page.tsx; src/lib/demo-finance.ts y demo-operations.ts. Nuevo tests/commitment-types.spec.ts; adaptación de textos y selección explícita de intereses en commitment-interest.spec.ts, commitment-completion.spec.ts, phase-two.spec.ts, phase-two-safety.spec.ts, money-input.spec.ts y select-touch.spec.ts. ROADMAP.md, CONTEXTO.md y este reporte actualizados. No se alteró el motor de cálculo de intereses.

Validación final: **126 pruebas correctas en una ejecución completa**, lint, typecheck y build correctos. Cuatro pruebas nuevas cubren catálogo/reutilización/renombrado con historial de pagos conservado, revisión/duplicados/referencias/restauración antigua y UI a 390/1440 px. En UI se comprueba lista inicialmente solo Sin tipo, borrador recuperable tras recarga, validación si la edición queda abierta, cancelar sin guardar, creación/reutilización y un mismo tipo con reglas distintas. Axe A/AA sin infracciones y sin desbordamiento horizontal. Las pruebas previas de capital, intereses, correcciones y cuotas permanecen correctas.

Puente actualizado en localhost:3002, manteniendo el túnel existente. Verificación pública con móvil táctil oscuro emulado: HTTP 200, lista inicial solo Sin tipo, creación/selección de Educación sin registros de pago y sin overflow. Captura local inspeccionada y confirmada como ignorada por Git. Revisión explícita sin mojibake y git diff --check sin errores. Sin commit ni push.

Revisión visual opcional en iPhone físico: Crear compromiso → Tipo de compromiso → Crear un tipo; comprobar que el nombre elegido se entiende y queda reutilizable. No se pide repetir pruebas financieras completas.
