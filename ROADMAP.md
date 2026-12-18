# Roadmap del proyecto

Fecha de inicio: 2026-12-04. Nombre de la app: **Remindme**.

## Acuerdo de ejecución

Orden vigente autorizado por el usuario el 2026-12-10: completar modelo y backend financiero, conectar todas las pantallas a PostgreSQL, retirar el demo y los mockups del producto, terminar PWA y notificaciones como último bloque de desarrollo, realizar QA integrado completo al final y desplegar después de resolver sus hallazgos y obtener autorización de publicación.

Se avanza con autonomía en el desarrollo y las comprobaciones técnicas de cada entrega. El QA completo del usuario se concentra al final; no es una condición para empezar cada bloque. Solo se solicita intervención cuando haga falta una decisión de negocio que no pueda deducirse, un paso personal de autenticación o aceptación/publicación. La autorización para retirar datos ficticios no implica importar ni borrar datos reales.

Las secciones de fases son el plan vigente. El registro de avances que aparece después conserva evidencia histórica: las restricciones y estados antiguos de cada entrega no sustituyen este orden.

Una casilla se marca solo con evidencia. Diseño aprobado, código implementado, comprobación local y aceptación del usuario son estados distintos.

| Bloque | Estado actual | Resultado pendiente |
| --- | --- | --- |
| Fases 0–1 | Implementadas | Conservar tema y componentes durante la integración. |
| Fase 2 | Prototipo funcional implementado | El producto autenticado ya usa PostgreSQL. Validación integrada en QA. |
| Fase 3 | Contratos implementados técnicamente | Revisión integrada del usuario en QA final. |
| Fase 4 | Núcleo conectado | Comprobación real de sesión/persistencia entre dispositivos. |
| Fase 5 | Implementada para revisión | App vacía, pantallas conectadas y exportación implementadas; completar comprobaciones restantes. |
| Fase 6 | Desarrollo implementado | Verificar entrega física y habilitar el proceso en el entorno final. |
| Fase 7 | En revisión | [Matriz de aceptación y operación](docs/validacion/REVISION-Y-DESPLIEGUE.md). |
| Fase 8 | Después de QA | Preparación y despliegue autorizado. |

Checkpoint financiero anterior: [SQL-3.md](docs/validacion/fase-4/SQL-3.md). Catálogos, compromisos, condiciones, cuotas, movimientos, pagos, reservas y borradores ya usan PostgreSQL en la app autenticada. Usuarios nuevos empiezan vacíos; no se importa localStorage ni la hoja personal. Ver el registro del 14 de diciembre para el estado actual de avisos y pruebas.

## Fase 0 — Contexto, diseños y control

- [x] Guardar el contexto original y las decisiones posteriores en la raíz.
- [x] Conservar los prototipos originales y las alternativas visuales.
- [x] Guardar las pantallas de la propuesta elegida como archivos consultables desde el proyecto.
- [x] Documentar qué diseño se aprobó y qué sigue siendo una propuesta.
- [x] Crear el proyecto Next.js + TypeScript + Tailwind y fijar las dependencias en el lockfile.
- [x] Verificar instalación, lint, tipos y compilación de producción.

Verificación: rutas locales accesibles, inventario de diseños, versiones instaladas y resultados de los comandos registrados al final de este documento.

## Fase 1 — Tema y componentes reutilizables

- [x] Centralizar colores semánticos principales/secundarios, superficies, textos y estados en la configuración de Tailwind.
- [x] Centralizar fuentes de títulos, subtítulos, contenido y cifras; tamaños, espacios, radios y sombras.
- [x] Centralizar animaciones breves y respetar movimiento reducido.
- [x] Implementar el panel de esquinas opuestas con la estructura de Jardín de luz y el tema de Luz con raíces.
- [x] Crear componentes compartidos: botones, campo monetario, selector de origen, cuota, aviso, resumen y navegación.
- [x] Verificar contraste, foco, teclado y adaptación a móvil/escritorio.
- [x] Fijar la navegación al borde inferior en móvil, con colores sólidos actuales, área segura y espacio final para que el contenido pueda desplazarse por encima; conservar el lateral en escritorio.

Verificación: cambiar un token actualiza todos sus usos; los componentes no duplican estilos ni reglas; revisión visual con la referencia aprobada. La calma se conserva con deuda o saldo bajo; no se marchita el jardín ni se castiga visualmente al usuario.

## Fase 2 — Pantallas y flujos con datos ficticios

- [x] Inicio: compromisos fijados, próximos pagos y cuentas; sin gráficas.
- [x] Compromisos: listado, detalle e historial; tipos comunes y personalizados. Calendario implementado, con revisión funcional aplazada por decisión del usuario.
- [x] Crear/editar compromiso: pago único, cuotas explícitas o recurrencia, varios días al mes, fin opcional y excepciones.
- [x] Distinguir deuda, cadena y ahorro: saldo pendiente, aportes/desembolso y acumulado/meta respectivamente.
- [x] Registrar pago menor, exacto o mayor; restaurar el sugerido al abandonar un campo vacío.
- [x] Banco: mostrar capital, intereses y cargos editables; permitir desglose pendiente y abono a capital confirmado.
- [x] Repartir un pago entre compromisos con una sola salida de dinero.
- [x] Elegir efectivo, cuenta o registrar sin afectar saldos; no exigir ingresos previos.
- [x] Saldo insuficiente: actualizar antes de pagar o continuar con saldo visible $0; guardar diferencia sin cobrarla contra ingresos futuros.
- [x] Actualizar saldo real como ajuste separado de ingresos y gastos.
- [x] Mi dinero: cuentas, efectivo, ingresos, gastos, categorías y transferencias propias.
- [x] Ingreso seguido de reparto opcional: reservar o confirmar pagos; saldo en cuenta separado del disponible libre.
- [x] Borradores recuperables al modificar datos o revisar el pago: abrirlo sin cambios no guarda nada. Nunca afectan cuotas, cuentas ni avisos antes de confirmar; revisar fecha y cambios al volver.
- [x] Confirmación, historial y correcciones auditables; reintentos sin pagos duplicados.
- [x] Contrapartes y datos de pago reutilizables; copiar no confirma un pago.
- [x] Avisos y ajustes: pantallas de configuración implementadas, sin simular envío real. Revisión funcional aplazada por decisión del usuario.

### Corrección del recorrido de creación y edición

La revisión del usuario detectó que el cierre técnico anterior no cubría la claridad del formulario completo. Se reabrió este recorrido dentro de fase 2; no depende de auth ni de la base de datos.

- [x] Ordenar datos del compromiso → cuotas e intereses → a quién pagas → avisos y revisión. Acción principal al final y acciones locales al pie del bloque de cuotas.
- [x] Registrar capital, intereses y cargos previstos por cuota o rango; permitir importes variables y desglose desconocido, sin inventar capital aplicado ni calcular una tasa no definida.
- [x] Validar que el desglose previsto sume cada cuota. Conservarlo en borradores, revisión y consulta; advertir antes de regenerar cuotas que lo contengan.
- [x] Configurar el desglose habitual de una recurrencia; las excepciones con otro importe quedan sin desglose.
- [x] Seleccionar, crear y editar contraparte dentro del compromiso usando los campos y servicio compartidos; guardar esos datos es una acción explícita independiente.
- [x] Mostrar la contraparte en la revisión y el desglose previsto al pagar; usarlo requiere una acción explícita y admite correcciones antes de confirmar el pago.
- [x] Reutilizar la card del saldo como base `Panel`, preservando el panel de Inicio y graduando protagonismo en variantes principal, contenido y listado.
- [x] Priorizar registros guardados y plegar altas/edición en administración; conservar apertura directa cuando la navegación expresa intención de crear. Guardar/cancelar recoge el formulario y devuelve el foco.
La aceptación visual pendiente en iPhone y la validación de extremo a extremo se concentran en fase 7. No bloquean el desarrollo de las fases siguientes ni se atribuyen como aprobadas por el usuario.


Verificación: recorrer los flujos en móvil y escritorio; saldos y cuotas coherentes con datos de ejemplo; no marcar como terminado lo que solo existe en los prototipos HTML.

Registro histórico del primer bloque, 2026-12-04: tras autorizar el inicio de fase 2 se implementaron Inicio, listado/detalle de tres compromisos, cuotas e historial local, pago individual con revisión, capital/intereses/cargos o desglose pendiente, cuenta/efectivo/sin descuento, saldo insuficiente, ajuste de saldo y borrador recuperable en este navegador. Se reutilizan el tema, `AppWorkspace`, `DueItem`, la navegación y los formularios de fase 1. Evidencia y límites en `docs/validacion/fase-2/README.md`. En aquella entrega se mantuvieron abiertas las casillas compuestas de listado/calendario, dinero y correcciones; el cierre posterior completa ese alcance. No se inicia auth, Neon ni SQL.

Cierre local de fase 2, 2026-12-04: completados los flujos restantes con datos ficticios y controles compartidos. Incluye creación/edición protegida, programación y calendario, deuda/cadena/ahorro, pagos repartidos con una sola salida, movimientos/categorías/cuentas, reservas, corrección con historial, contrapartes y preferencias de avisos. La entrega inicial parcial queda como registro histórico; ya no describe el alcance actual. Evidencia actual en `docs/validacion/fase-2/CIERRE.md`: 56 casos comprobados entre ejecución general y repetición enfocada, además de lint, tipos y build. Los límites de corrección y edición protegida están documentados allí. Pendiente la revisión del usuario en su dispositivo; las fases 3 a 6 conservan sus casillas abiertas.

## Fase 3 — Cerrar el modelo financiero y sus contratos

Estado: contratos del bloque implementados y comprobados técnicamente; no implica aceptación integrada. Se conserva el comportamiento acordado y los helpers existentes; contrato en [FASE-3.md](docs/modelo/FASE-3.md). Núcleo en SQL-2, conciliaciones en SQL-3 y compensaciones en [CORRECCIONES.md](docs/validacion/fase-4/CORRECCIONES.md).

- [x] Caso local de ingreso/gasto histórico ya incluido en el último saldo real de una cuenta, sin repetir efecto monetario.
- [x] Caso local de pago con cuenta ya incluida y compromiso todavía pendiente; consulta de pagos activos sin repetir aplicaciones.
- [x] Cerrar entidades y referencias por usuario: cuentas, tipos configurables, contrapartes, compromisos, condiciones por fecha, cuotas, movimientos, pagos/aplicaciones, ajustes, reservas, borradores e historial.
- [x] Implementar mapper monetario SQL/HTTP exacto y dominio SQL sin redondeo implícito: COP, centavos enteros en dominio, decimales como texto en SQL/HTTP; fecha de cuenta YYYY-MM-DD en America/Bogota y auditoría TIMESTAMPTZ. Casos límite comprobados en SQL-1; los modelos de otros flujos siguen pendientes.
- [x] Especificar comandos y validaciones de servidor reutilizando las reglas existentes: deuda/capital/intereses/cargos, cuotas/aportes, acumulación, reparto y desembolso. Las etiquetas siguen siendo configurables por el usuario.
- [x] Definir idempotencia por usuario y operación: mismo id y contenido devuelve el resultado previo; mismo id con contenido diferente se rechaza.
- [x] Definir revisión/concurrencia, transacciones y auditoría: un fallo o conflicto no deja descuentos, aplicaciones o reservas parciales.
- [x] Transferencias históricas con inclusión independiente por cuenta, revisión de ambos efectos y referencias SQL del mismo propietario (SQL-3).
- [x] Corregir el último pago incluido conservando cuenta/corte y reemplazando solo su aplicación; asociar una única salida a un pago previo sin cuenta, sin volver a abonarlo.
- [x] Correcciones de importe con movimientos posteriores mediante compensación explícita: capital automático, condiciones históricas, estimaciones visibles y cortes reales conservados; referencias/idempotencia SQL y recorrido móvil/escritorio comprobados en CORRECCIONES.md. Cambiar fecha/cuenta/compromisos no forma parte de esta corrección.
- [x] Pago anterior ya incluido sin registro identificable: antecedente informativo confirmado, sin cambiar cuentas/deuda/cuotas ni inventar desglose; separado de los totales aplicados. No reconstruye cuotas por inferencia.
- [x] Comprobar los contratos cerrados con casos de dominio/SQL: reparto, anticipos, saldo insuficiente, ajustes, diferencia de saldo, intereses variables y conciliación sin doble conteo. Compensación posterior verificada en CORRECCIONES.md.

Criterio de salida: contratos implementables y resultados esperados definidos para migrar cada operación. Las decisiones de negocio abiertas se resuelven en este bloque; no se presentan como garantías que ya tiene el demo.

Evidencia previa: [CHECKPOINT-1.md](docs/validacion/fase-3/CHECKPOINT-1.md), [CHECKPOINT-2.md](docs/validacion/fase-3/CHECKPOINT-2.md). Las 137 pruebas previas corresponden al dominio/prototipo local; no prueban transacciones SQL.

## Fase 4 — Completar Auth y persistencia financiera real

Estado: parcial. Base dedicada Remindme, rama development y Auth existentes. Detalles en [NEON.md](docs/validacion/fase-4/NEON.md) y [AUTH.md](docs/validacion/fase-4/AUTH.md).

- [x] Crear el proyecto y base dedicados en Neon; comprobar PostgreSQL con TLS y guardar credenciales administrativas fuera de Git.
- [x] Elegir pg como único driver SQL e incorporar db:check.
- [x] Habilitar Managed Better Auth y verificar que Google usa credenciales OAuth propias configuradas por el usuario.
- [x] Integrar SDK 0.8.2 con Next.js 16.5.0, acceso Google, proxy, API y validación de sesión en servidor.
- [x] Comprobar técnicamente protección ante sesión inventada, orígenes externos, callback externo y configuración ausente; inicio de OAuth real y accesibilidad móvil/escritorio. Ocho pruebas de Auth registradas.
- [x] Incorporar menú de cuenta reutilizable: avatar de Google o inicial, nombre/correo y Cerrar sesión, accesible desde el encabezado móvil y escritorio.
- [x] Implementar el patrón de migraciones, versiones/checksums, restricciones/RLS y esquema inicial de cuentas/catálogos; aplicar 001/002 y documentar recuperación sin borrado de esquemas. [SQL-1.md](docs/validacion/fase-4/SQL-1.md).
- [x] Ampliar el esquema a compromisos, condiciones, cuotas y demás operaciones con sus contratos cerrados; la migración inicial no cierra todo el modelo financiero.
- [x] Crear remindme_runtime, separar DATABASE_URL de DATABASE_ADMIN_URL y comprobar permisos limitados, RLS y ausencia de acceso a Auth administrado. Sin semillas de ejemplo.
- [x] Aplicar propiedad derivada de la sesión y referencias del mismo usuario en lecturas y escrituras; comprobar dos usuarios y accesos a ids ajenos mediante pruebas técnicas.
- [x] Implementar GET/POST de cuentas con sesión, validación compartida, creación en cero, edición de metadatos, revisión, auditoría y recibos idempotentes. Ocho pruebas SQL y nueve Auth/API verificadas.
- [x] Completar servicios de saldos/ajustes, tipos, categorías, contrapartes, compromisos, condiciones y cuotas; conectar las pantallas en un flujo coherente.
- [x] Implementar ingresos, gastos, desembolsos y transferencias; ajustes absolutos separados de movimientos y saldos nunca negativos según la regla acordada.
- [x] Persistir pagos individuales/repartidos con revisión, desglose, idempotencia y una única salida de dinero, dentro de una transacción.
- [x] Persistir conciliaciones, correcciones e historial auditable según fase 3, sin recalcular silenciosamente pagos anteriores. Migraciones 004–007 y pruebas SQL en SQL-3/CORRECCIONES.md.
- [x] Persistir reservas y borradores por usuario; guardar solo cambios efectivos, permitir descartar y revalidar al retomar.
- [x] Sustituir el proveedor local del demo por el acceso real al servidor en todas las pantallas financieras; manejar espera, errores y conflictos sin mostrar éxito antes de confirmar el servidor.
- [x] Verificar automáticamente recarga del proveedor, conflicto entre pestañas, respuesta perdida/reintento, revocación/cambio de identidad simulados y cierre durante guardados; no repoblar memoria con respuestas tardías. Evidencia y alcance en [SESION-PERSISTENCIA.md](docs/validacion/fase-4/SESION-PERSISTENCIA.md).
- [x] Comprobar rollback SQL completo de un pago y reiniciar el servidor conservando el estado existente de Neon. Estado actual vacío: esto no prueba aún continuidad de registros confirmados entre dispositivos reales.
- [ ] Comprobar con sesiones Google y dispositivos reales la continuidad de registros/borradores, revocación, cierre y regreso desde caché. Se ejecuta en fase 7, sin bloquear PWA/notificaciones ni atribuir esa aceptación a pruebas con dobles.

Criterio de salida: flujo financiero completo respaldado por PostgreSQL, aislado por usuario, con validaciones y efectos atómicos. La existencia de Neon o separar claves de localStorage no cierra este bloque.

## Fase 5 — Producto conectado y retirada del prototipo

Estado: en desarrollo. Inicio conserva su diseño aprobado. App autenticada conectada y vacía por defecto; catálogo y proveedor local solo para el arnés técnico explícito de pruebas, sin ejemplos en producción.

- [x] Usuarios nuevos empiezan sin cuentas, deudas, cuotas, saldos ni operaciones ficticias. Mostrar estados vacíos y acciones claras para crear sus propios datos.
- [x] Retirar inicializadores de ejemplo y el modo demo de la aplicación, incluidos datos precargados, mensajes de demostración y accesos al catálogo de prueba que no formen parte del producto.
- [x] Revisar el inventario y eliminar los mockups/prototipos solicitados, actualizando enlaces y referencias activas. No borrar componentes usados por las pantallas reales ni documentación necesaria de reglas/evidencia.
- [x] Conservar fixtures únicamente dentro de pruebas automatizadas aisladas; no ejecutar semillas de ejemplo sobre usuarios ni importar localStorage a PostgreSQL automáticamente.
- [ ] Revisar Inicio, Compromisos y Mi dinero con datos reales: acciones, fechas, selección, regreso, formulario plegable, formato COP y estados de carga/error/vacío. No rediseñar Inicio.
- [x] Consulta del calendario y preferencias conectadas: programación recurrente recuperada desde SQL, navegación de mes/detalle y ajustes desde el menú de cuenta. Los envíos reales siguen en fase 6.
- [x] Implementar exportación de registros propios, conservando precisión y trazabilidad.
- [x] Protección técnica de cambio de cuenta: precondición de identidad de pestaña en /api/finance, rechazo antes de SQL y retirada del estado/borradores ante 401. Caché privada/no-store; aceptación física de cierre, dos usuarios y regreso queda en QA final.
- [x] Guíame opcional por sección, con pasos y dos caminos independientes (dinero o compromisos); reutilizar Modal, sin inicio automático ni obligación de crear deudas. Pruebas 390/1440 y Axe en SQL-3.
- [x] Documentar cualquier carga inicial futura como proceso separado: origen, fechas de corte, mapeo, conciliación y vista previa; ejecutar una importación real solo con autorización concreta. No es requisito para que un usuario nuevo use la app desde cero.

Criterio de salida: app utilizable desde cero con persistencia real; sin mockups ni datos ficticios incorporados al producto. No se presenta una limpieza de archivos como sustituto de conectar los servicios.

## Fase 6 — PWA y notificaciones, último bloque de desarrollo

Se inicia después de integrar y comprobar técnicamente el núcleo y retirar el demo. Precede al QA integrado final y al despliegue.

Alcance definido el 2026-12-12 en [PWA-CONEXION.md](docs/modelo/PWA-CONEXION.md): apertura y ayuda pública sin conexión tras su preparación. Los datos privados, los guardados y la sesión requieren servidor. El primer bloque de PWA incluye instalación, recuperación y estados de guardado. El envío está implementado. La entrega real y la aceptación física siguen pendientes.

- [x] Añadir manifest con modo independiente, iconos para instalación y acceso público a los recursos de PWA. Verificados en navegador automatizado.
- [ ] Comprobar instalación y modo independiente en iPhone y Android físicos con HTTPS durante el QA final.
- [x] Definir caché, funcionamiento sin conexión, borradores, resultado dudoso y recuperación por usuario. Contrato en PWA-CONEXION.md; revisión documental del código, sin declarar implementación ni QA.
- [x] Abrir recuperación y ayuda sin red mediante caché pública limitada. Comprobado que la API falla como API y que la caché no contiene rutas financieras ni respuestas autenticadas.
- [x] Implementar pausa/recuperación de conexión y estados de guardado: pendiente en memoria, borrador confirmado en SQL y pago con resultado incierto. Revalidar usuario/revisión antes de retomar; no enviar pagos automáticamente al reconectar.
- [ ] Comprobar actualización del worker con formularios y pagos en vuelo. El worker sigue el ciclo normal de espera y no fuerza la recarga de ventanas activas.
- [ ] Conservar/revalidar borradores y sesión al cerrar y volver a abrir la PWA, sin convertirlos en pagos confirmados.
- [x] Completar configuración de avisos de vencimiento e inactividad, independientes y editables, con herencia y excepción por compromiso.
- [x] Inactividad: primer aviso a los 46 días por defecto, plazo/frecuencia editables y opción de apagar.
- [x] Implementar suscripciones push por usuario/dispositivo y su gestión al cerrar o cambiar cuenta; solicitar permisos desde una acción comprensible.
- [x] Implementar proceso programado Node con lectura de estado confirmado y comprobación en seco.
- [ ] Revisar costos y límites del proveedor elegido y activar el proceso en el entorno de despliegue.
- [x] Controlar duplicados, reintentos, errores de envío y suscripciones caducadas; respetar zona horaria y preferencias vigentes.
- [x] Usar avisos genéricos sin datos financieros visibles, vencimiento de envíos pendientes y apertura con sesión; desvincular suscripción previa al cambiar cuenta. No prometer entrega offline inmediata ni baja remota sin conexión.
- [x] Preparar la verificación técnica de entrega con PWA cerrada. La recepción física en iPhone y aceptación del comportamiento se comprueban en fase 7.

Criterio de salida: PWA y envíos reales implementados, con evidencia técnica. Una pantalla de preferencias no equivale a notificaciones funcionales.

## Fase 7 — QA completo al final

Se concentra aquí la prueba integral del usuario, después de completar fases 3–6. Las pruebas técnicas durante desarrollo continúan en cada bloque. No se declara aceptación del usuario por haber pasado pruebas automáticas.

- [x] Preparar matriz de revisión y comprobación aislada de SQL.
- [ ] Validar en HTTPS con dos cuentas Google de QA y dispositivos reales.
- [ ] Google completo: entrar, volver a la app, recargar, caducar/revocar sesión, cerrar, regresar con el navegador y cambiar cuenta; probar dos usuarios.
- [ ] Crear/editar cuentas, contrapartes, tipos y compromisos; fechas, frecuencia y cuotas variables o sin cantidad conocida.
- [ ] Ingresos/salidas/transferencias, actualizar saldo real, reservas y pagos parciales/exactos/anticipados/repartidos; capital, intereses, cargos y cambios de condiciones.
- [ ] Historial, correcciones, conciliaciones y exportación: sin pagos ni efectos duplicados, con trazabilidad de los ajustes.
- [ ] Reintentos, doble confirmación, pestañas concurrentes, pérdida de conexión y fallo intermedio; sin escrituras parciales ni acceso cruzado.
- [ ] Persistencia tras reinicio y en otro dispositivo; borradores recuperables/descartables y usuario nuevo vacío.
- [ ] Aceptación visual y de uso en iPhone físico y escritorio: menú de cuenta, navegación, teclado, foco, scroll y accesibilidad.
- [ ] Instalar PWA y recibir avisos reales con ella cerrada en iPhone; comprobar permisos, preferencias, vencimiento/inactividad y ausencia de duplicados.
- [ ] Registrar y corregir hallazgos; repetir los casos afectados hasta cerrar los bloqueantes y obtener aceptación final.

Criterio de salida: QA integral con evidencia y hallazgos bloqueantes resueltos; alcance aprobado para publicar. Una compilación correcta no equivale a QA final.

## Fase 8 — Preparación y despliegue

Después del QA, con autorización de publicación. No ejecutar la carga inicial personal por el mero hecho de desplegar.

- [ ] Revisar costos y límites vigentes de hosting, Neon, Auth, push y tareas programadas; configurar solo recursos autorizados.
- [ ] Preparar ambiente de producción, variables, rol SQL, migraciones y respaldo/recuperación; separar usuarios/datos de desarrollo y QA.
- [ ] Configurar dominio definitivo, orígenes y callbacks de Google/Neon; revisar estado público del cliente OAuth y requisitos aplicables para admitir usuarios.
- [ ] Preparar monitoreo de errores y de tareas/envíos, sin exponer secretos ni datos privados.
- [ ] Publicar tras autorización y comprobar acceso, persistencia, instalación y envío desde el entorno final.
- [ ] Documentar operación, actualización, respaldo y reversión; registrar la evidencia del despliegue.

Criterio de salida: entorno publicado y comprobado. La comprobación breve posterior al despliegue valida la configuración final y no sustituye el QA completo de fase 7.

## Después del MVP

- [ ] Presupuesto por quincenas y fechas de cobro; flujo proyectado y dinero comprometido.
- [ ] Simulaciones de abonos/amortización, patrimonio y evolución de deuda.
- [ ] Importación revisada de extractos/comprobantes, Atajos de iOS y captura autorizada en Android.

El acceso multiusuario y la separación de datos forman parte del producto de fase 4; no se dejan para después del MVP.

## Registro de avances, fallos y pendientes

### Avisos y revisión · 2026-12-14

Migración 008 aplicada únicamente en Remindme de desarrollo tras ensayo aislado. Ajustes permite activar o desactivar este dispositivo, con permiso por acción explícita. API privada, gestión de sesión, worker, destino autenticado por token y tarea Node con horario de Bogotá. La tarea procesa únicamente datos confirmados. La ejecución en seco terminó con cero envíos. Claves locales fuera de Git.

Build, tipos, ESLint y revisión UTF-8 correctos. Pasaron 202 pruebas de interfaz y lógica, 11 de Auth/API y 24 SQL en PostgreSQL local. En Neon pasaron 23 SQL y se repitieron los cuatro casos de avisos finales tras añadir la comprobación del cambio de revisión. Edge a 390 px con permisos y API simulados verificó activación y baja. Se comprobó espera del worker con formulario abierto. Sin evidencia todavía de actualización durante un pago en vuelo ni entrega física con la PWA cerrada.

Queda la [revisión integrada y puesta en servicio](docs/validacion/REVISION-Y-DESPLIEGUE.md). No se activó el proceso continuo, no se enviaron avisos externos ni se publicó la app.

| Fecha | Fase | Resultado y evidencia | Fallo o pendiente | Siguiente paso |
| --- | --- | --- | --- | --- |
| 2026-12-04 | 0 | Roadmap creado antes del código. Destino nuevo verificado; no había proyecto previo ni AGENTS.md en sus directorios superiores inspeccionados. | Falta archivar diseños y verificar la base. | Guardar referencias y preparar el stack. |
| 2026-12-04 | 0 | Contexto original y decisiones guardados; 6 originales cotejados por SHA-256; 13 pantallas separadas, flujo navegable, Inicio aprobado y 4 referencias anteriores exportados. Índice en `disenos/index.html`; inventario y hashes guardados. JavaScript de los fragmentos verificado. | No se repitió una revisión visual de cada exportación; requieren algunos recursos de Internet. XLSX no recuperado en esta fase. | Conservar las referencias al construir las pantallas reales. |
| 2026-12-04 | 0 | Next.js 16.5.0, React 19.3.1, TypeScript 5.9.3 y Tailwind 4.3.5 instalados con lockfile. `npm ci`, `npm run lint`, `npm run typecheck` y `npm run build` terminaron correctamente. Auditoría de npm: 0 vulnerabilidades reportadas en esa ejecución. | La instalación avisa que ESLint 9.39.5 está fuera de soporte. Se conserva por los peers de los plugins import, jsx-a11y y react de eslint-config-next 16.5.0; no se fuerzan peers incompatibles de ESLint 10. Revisar al actualizar ese conjunto. | Continuar Fase 1 sin instalar auth ni acceso SQL. |
| 2026-12-04 | 1, parcial | Tema central en `tailwind.config.js`, cargado con `@config`; clases semánticas, paletas clara/oscura y movimiento reducido presentes en CSS compilado. `Panel` y `Button` reutilizables. Inicio de preparación respondió HTTP 200; servidor de comprobación detenido. | No hay pantallas financieras implementadas, revisión visual móvil/escritorio ni componentes de formulario completos. Fuentes del sistema como fallback, sin descarga externa. | Completar componentes monetarios/origen/avisos y construir Inicio con datos ficticios. |
| 2026-12-04 | 1, terminada localmente | Componentes reutilizables completados y catálogo en `/sistema-visual`. Lint, tipos, build y 9 pruebas de navegador correctos. Axe sin infracciones detectadas en 6 combinaciones claro/oscuro y 320/390/1280 px; teclado, foco, movimiento reducido y propagación de un token comprobados. Capturas y reporte en `docs/validacion/fase-1/`. | Se corrigieron el contraste del texto secundario claro, una interferencia del foco al reemplazar el importe y la prioridad del tamaño del campo. No hay prueba en iPhone físico ni certificación integral de accesibilidad. No se implementan pagos ni navegación financiera real en esta fase. | Fase 2: construir Inicio y demás pantallas con datos ficticios, reutilizando estos componentes. |

### Evidencia de la base

Cierre de ajustes de fase 1, 2026-12-04: el usuario autoriza commit y push a `main` de la navegación elegida, las verificaciones y la exclusión permanente de capturas. Los registros anteriores describen el estado de cada revisión. La fase 2 queda sin iniciar hasta una nueva indicación explícita.

Selección final y verde salvia, 2026-12-04: el usuario descarta la clásica. Se elimina `app-navigation.tsx`, sus ramas y el comparador; `FloatingNavigation` queda directamente activa con transición horizontal y lateral de escritorio. Material y burbuja recuperan verde salvia; los reflejos blancos se reducen. Lint, tipos, build y 26 pruebas correctos. Capturas de validación excluidas en `.gitignore` y regla permanente en `AGENTS.md`; las 12 iniciales se retiran del índice sin borrar los archivos locales ni reescribir el historial publicado. Las pruebas exitosas ya no generan capturas; se conserva solo `screenshot: only-on-failure` en una carpeta ignorada. Sin commit ni push de esta entrega.

Corrección final del tinte: se separa `bg-glass-sheen` (imagen de reflejo) del token de color `glass-reflection`, que antes coincidían y sobrescribían el color base. Compilación final y 7 pruebas enfocadas de vidrio, lateral, contraste y movimiento correctas después de esa corrección. La suite de 26 pasó antes de este último ajuste de nombre; no se atribuye otra ejecución completa. La validación del material servido se realiza sin guardar capturas.

Transición de selección y transparencia, 2026-12-04: `NavigationIndicator` reutilizable mantiene una sola burbuja y la desplaza horizontalmente entre las tres opciones; una deformación breve acompaña el cambio. Duración, curva, geometría y material centralizados en Tailwind; respeta movimiento reducido. La flotante reduce la opacidad de fondo a aproximadamente 44 % en claro y 50 % en oscuro, y sustituye el relleno sólido del seleccionado por vidrio con borde/reflejo. Clásica y lateral se conservan. Lint, tipos, build y **26 pruebas** correctos; revisión visual y capturas en [transición de vidrio](docs/validacion/transicion-vidrio/README.md). Este cambio anima la selección del catálogo, no implementa aún transiciones entre pantallas financieras de fase 2.

Afinado de vidrio, 2026-12-04: la variante flotante recibe un acabado web inspirado en Liquid Glass, solicitado explícitamente por el usuario: más transparencia, blur de 28 px, saturación moderada y reflejo/borde iluminado. Todos los valores permanecen en Tailwind; clásica y escritorio conservan su presentación. Lint, tipos, build y 5 pruebas enfocadas correctos, con contraste automático y revisión visual en claro/oscuro. Evidencia en [ajuste Liquid Glass](docs/validacion/liquid-glass/README.md). Sin nuevas dependencias, commit ni push.

Comparación de navegación, 2026-12-04: por solicitud del usuario se conserva la clásica y se añade `FloatingNavigation`, variante flotante con vidrio, aparte de `AppNavigation`. Comparten destinos y eventos a través de `NavigationItems`. El catálogo permite alternar Clásica → Flotante → Clásica, manteniendo importe, cuenta y sección. Se verifica reserva de espacio/área segura en ambas y lateral en escritorio. Lint, tipos, build y 24 pruebas correctos; capturas y límites en [comparación de navegación](docs/validacion/comparacion-navegacion/README.md). La comparación no reemplaza la decisión visual final del usuario ni inicia fase 2.

Actualización de navegación móvil, 2026-12-04: barra inferior fija en `AppWorkspace` antes de fase 2, por instrucción del usuario; sin efecto vidrio. La reserva de espacio se calcula con la altura real de la barra mediante `ResizeObserver`, más margen de lectura; incluye área segura y `viewport-fit=cover`. El documento conserva scroll normal y los campos tienen margen de desplazamiento a través de `scroll-padding-bottom`. Escritorio mantiene el lateral desde 1024 px. Ver [validación de barra móvil](docs/validacion/barra-movil/README.md). La aprobación previa del iPhone no se considera una prueba física de este ajuste nuevo.

Actualización visual posterior a fase 1, 2026-12-04: escritorio adaptado con cabecera y navegación lateral en `AppWorkspace`; selector propio con `SelectField`/Radix y `SourceSelect`. Lint, tipos y build correctos; 13 pruebas generales más 4 del selector verificadas sobre el mismo código. Móvil conserva la composición aprobada (comparación de imagen a 390 px); el selector cambia por instrucción del usuario. El usuario reportó aprobación previa de la vista en iPhone. Evidencia, límites y capturas en [validación de escritorio y selector](docs/validacion/escritorio-selector/README.md). Servidor y túnel temporal dejados activos por su solicitud; fase 2 sigue pendiente.

- Node.js de la ejecución: 22.18.0; npm: 10.9.3.
- `npm ci --no-fund`: instalación reproducible desde el lockfile, completada.
- `npm run lint`: sin errores ni advertencias de código en la ejecución final.
- `npm run typecheck`: completado.
- `npm run build`: compilación de producción y generación estática completadas.
- Comprobación HTTP temporal en `127.0.0.1:3217`: 200 y contenido esperado; proceso propio detenido al finalizar.
- CSS generado: `bg-panel-glow`, `rounded-panel`, `font-title`, `text-title`, paletas y `prefers-reduced-motion` presentes.
- Archivo de diseños: 6 originales idénticos por SHA-256, 13 fuentes de pantalla con sintaxis JavaScript válida; revisión de mojibake sin hallazgos.
- Git local inicializado en `codex/project-setup`, sin commit, remoto ni push.

## Control de alcance de esta entrega

Actualización 2026-12-04: el usuario eligió **Remindme**. Nombre centralizado en `src/config/app.ts` y aplicado al encabezado y título del navegador. Documentación vigente actualizada; los prototipos históricos se conservan sin modificaciones. No cambia el nombre técnico de la carpeta ni del paquete.

El usuario autorizó terminar las fases 1 y 2; sus componentes, pantallas y flujos con datos ficticios quedaron implementados y verificados localmente. La entrada antigua `/sistema-visual` abre la app; el catálogo se conserva aparte en `/componentes`. El siguiente paso del roadmap es el modelo de datos y contratos de fase 3, todavía sin iniciar. Auth, Neon y SQL no se configuraron.

Autorizado y realizado: roadmap, archivo de diseños y contexto, stack base, tema reutilizable y pantallas/flujos locales de fase 2. Auth, Neon, SQL, importación, PWA, envío real de avisos y despliegue se mantienen en fases posteriores; esta entrega no los configura.

Corrección de acceso desde el puente: se reprodujo que el navbar del catálogo solo cambiaba la selección local. `/sistema-visual` ahora redirige a Inicio; la muestra se conserva en `/componentes` con salida explícita a la app. La navegación funcional mantiene sus enlaces y diseño. La prueba de regresión entra por el enlace antiguo y toca Inicio, Compromisos y Mi dinero.

Formato COP durante la edición: `MoneyInput` ahora usa el helper TypeScript `formatMoneyInput` para mostrar moneda mientras se escribe en todos los importes compartidos, sin esperar al blur. Mantiene cursor, centavos provisionales, cero explícito y sugerido al dejar vacío. El estado y las operaciones siguen recibiendo centavos enteros numéricos, sin cambios de contrato ni migración de datos. Seis pruebas enfocadas correctas para formato, precisión, selección/borrado, cuota, ahorro/meta/recurrencia/excepciones, desglose bancario, movimientos, reservas y saldo real. Comprobación del puente con móvil emulado: visible `$ 85.000,50` con foco y borrador `8500050` de tipo `number`.

Verificación final del formato COP: 64 pruebas correctas en la suite completa, además de lint, tipos y build. Evidencia detallada en `docs/validacion/fase-2/CIERRE.md`.

Configuración compacta de cuotas: se reemplaza el alta manual una a una de cuotas finitas por `InstallmentPlanner`, con selector de cantidad, semanal/cada 14 días/quincenal dos veces al mes/mensual, fecha e importe base. Se genera toda la programación y se pliega; valores diferentes se editan por cuota o por rango. El resumen compartido mantiene plegado el detalle en edición, revisión y consulta. Las cuotas anteriores no se sustituyen hasta confirmar la regeneración del borrador y se conserva la protección de compromisos con pagos. Siete pruebas enfocadas correctas para 24/64 cuotas, centavos, fechas, borradores, ajustes y regeneración; suite general de 71 pruebas correcta antes del afinado final de validación de días inactivos de otra frecuencia. Los centavos se presentan siempre con dos dígitos cuando no son cero.

Cierre de configuración compacta: siete pruebas enfocadas correctas también después del afinado final de validación, con tipos/lint/build correctos y servidor actualizado activo. Los datos anteriores se conservan.

Claridad de valores diferentes: se convierte el configurador en dos pasos explícitos. «Definir valores diferentes» abre el editor y lleva el foco a «Valores de tus cuotas»; la cuota seleccionada muestra su importe y se permite cambiar una o varias a la vez. El resumen queda después del editor, las fechas son opcionales y los avisos de rehacer se limitan a ajustes reales que se perderían. Cambiar cantidad sobre cuotas uniformes o elegir valores diferentes conserva el recorrido sin confirmaciones innecesarias. Diez pruebas enfocadas correctas y 37 pruebas del configurador/flujo financiero correctas sobre la compilación final; lint, tipos y build correctos. Verificación adicional mediante el puente en móvil emulado, con el paso de valores abierto y sin aviso innecesario.

Usabilidad de desplegables: ajuste central en `SelectField`, conservando su API, selector propio y comportamiento de teclado. Altura limitada al menú completo, opciones táctiles más grandes, desplazamiento con dedo, fondo atenuado para cerrar sin activar la página y animación de opacidad breve sin desplazar objetivos. La zona de cierre usa un portal separado para no dejar capas inertes al encadenar varios selectores. Cuatro pruebas táctiles enfocadas correctas, incluida selección al final de 64 opciones. Lint, tipos y build correctos; suite completa de 78 pruebas correcta. Comprobación del puente: menú limitado a 320 px, opciones de 48 px, cierre con toque fuera y fondo nuevamente operable, conservando el valor.

Separación visual del configurador de cuotas: fondo verde más oscuro sin bordes mediante el token semántico `inset` de Tailwind, con equivalente claro. El resumen compartido muestra importes distintos agrupados por rangos consecutivos; se ven hasta cuatro rangos y el resto se despliega, conservando el detalle completo de fechas. Los botones «Aplicar a estas cuotas» y «Listo con los valores» quedan en filas separadas, con 24 px de distancia y ancho completo en móvil. Diez pruebas del configurador correctas, lint y build con tipos correctos. Comprobación del puente a 390 y 1440 px: valores por rangos visibles, sin desbordamiento horizontal y separación de botones correcta. Tema oscuro local comprobado sin bordes. Servidor actualizado; sin push ni cambios en datos guardados.


Detalle de fechas recuperado del diseño original: `DateBadge` reutilizable presenta mes y día, conserva la fecha completa accesible mediante `time` y usa UTC para no desplazar la fecha civil. `DueItem` incorpora una línea vertical tenue entre filas consecutivas dentro del mismo grupo; no se prolonga después de la última ni cruza grupos o compromisos sin cuotas pendientes. Las cards de Compromisos incorporan la misma ficha sin conectarse entre sí. Tamaño y tipografía centralizados en Tailwind. Catálogo actualizado. 36 pruebas existentes de componentes, pagos y navegación correctas, lint y build con tipos correctos; revisión de Inicio y Compromisos a 320, 390 y 1440 px sin desbordamientos y Axe A/AA sin infracciones en Inicio oscuro. Servidor y puente actualizados; aceptación visual en iPhone pendiente.


Ajuste del criterio de cierre acordado: fase 2 se entrega como prototipo funcional con reglas verificadas técnicamente y revisión visual progresiva del usuario por el puente. Calendario, avisos y ajustes se mantienen implementados sin solicitar ahora su aceptación funcional. Las pruebas completas con datos persistidos y autenticación quedan para la integración real; no se presenta el prototipo como listo para producción.

Corrección de orientación y jerarquía: dos acciones principales en Mi dinero y el resto bajo «Más opciones»; dinero apartado como opción secundaria explicada y resumen local visible cuando existe un apartado. Cuentas configurables por nombre libre y tipo (banco, billetera o efectivo), con edición sin alterar saldo, identidad ni movimientos. Fechas de cards en la esquina superior izquierda, eliminando la fecha visual repetida. Campos móviles de al menos 16 px, desplegables sin enfocar el teclado automáticamente en pantallas táctiles, foco sin scroll forzado y nuevas pantallas/pasos principales desde arriba. El bloque global repetido se conserva; propuesta de reemplazo contextual en CONTEXTO.md, pendiente de aprobación y ejecución.


Navegación de pagos y regreso: toda la fila de próximos pagos (nombre, descripción, fecha e importe) es un único botón accesible, sin botones anidados. Las entradas con compromiso explícito abren sus datos de pago directamente; la selección general se reserva para entrar sin deuda elegida o volver a elegir. El origen de navegación se conserva como destino interno explícito (Inicio, lista, detalle, Mi dinero o apartados), independiente de la cuenta de origen financiera. Controles de regreso reutilizables arriba en selección, borrador, edición, revisión y resultado; revisión de compromiso, movimiento y apartado también permiten volver arriba. Volver conserva datos sin confirmar; cambiar de deuda requiere confirmar antes de sustituir otro borrador. Una corrección de pago repartido vuelve al detalle desde el que se abrió, aunque el compromiso principal del pago sea otro. 95 pruebas correctas en una ejecución completa, lint y build con tipos correctos. Puente actualizado y verificación táctil emulada de nombre/fecha/importe y regreso a Inicio con borrador conservado. Aceptación visual física pendiente, sin pedir una repetición financiera completa.


Borrador descartable desde Inicio: el aviso se sustituye por una card discreta y compacta con compromiso, importe y acciones Retomar/Descartar. La confirmación de descarte se reutiliza en Inicio y en la recuperación del pago, con helper único que elimina solo el borrador esperado sin alterar revisión financiera, cuentas, cuotas, reservas ni historial. Cancelar conserva los datos y confirmar devuelve el foco a Registrar un pago. 22 pruebas enfocadas correctas, lint y build con tipos correctos; descarte comprobado en el puente móvil emulado, sin cambios de saldo ni registros. La corrección posterior condiciona el guardado a cambios reales o revisión explícita, sin caducidades ni borrado automático de datos.


Corrección de la causa del borrador automático: abrir un pago desde Inicio, enlace directo o selección general mantiene los valores sugeridos solo en memoria. Enfocar, desenfocar, introducir el mismo valor, volver o recargar no persisten un borrador. Un cambio real o avanzar a revisión sí guarda los datos para recuperarlos. El guardado comprueba el borrador esperado para no sustituir otro llegado desde otra pestaña. Los borradores anteriores se conservan y se pueden descartar explícitamente. 103 pruebas correctas en suite completa, lint y build con tipos correctos; en el puente móvil emulado se comprobó draft null al abrir/volver y card ausente, y persistencia al cambiar a $125.000.


Asociación de contraparte coherente: el pago hereda la contraparte del compromiso. Se elimina el enlace genérico de gestión cuando no hay asociación y se ofrece una acción secundaria de asociar/cambiar, con selector limitado a ese compromiso dentro del mismo flujo. Guardar o cancelar vuelve al pago conservando importe, nota, origen y reparto; cambiar una asociación no crea por sí mismo un borrador de pago. La creación/edición de los datos compartidos sigue en Crear/Editar compromiso. Se explicita que Copiar datos es para el banco/billetera. Se muestran asociaciones independientes en pagos repartidos y nombre de la contraparte en la revisión. La revisión protegida de correcciones mantiene bloqueado este cambio hasta terminar o descartar la corrección.


Validación del ajuste de contraparte: 108 pruebas correctas en una ejecución completa, lint y build con tipos correctos. Se comprueban asociación/cancelación a 390/1440 px con importe, nota y origen conservados, metadatos de un solo compromiso, protección de concurrencia, bloqueo durante corrección, asociaciones independientes en repartos y ausencia de borrador de pago al cambiar únicamente la contraparte. En el puente móvil oscuro emulado, guardar vuelve a la misma URL del pago con importe sugerido intacto, draft null, cero registros y saldo de ejemplo intacto. Axe sin infracciones en asociación y pago; servidor actualizado y túnel conservado.


Footer provisional: se retira el resumen global repetido y se deja una línea con nombre y modo de demostración. Las cards reales de cuentas permanecen en Mi dinero. La composición de escritorio de la app se adapta a dos columnas (navegación y contenido); el catálogo conserva la secundaria de sus muestras.

Implementación financiera autorizada el 2026-12-07:
- [x] Condiciones del compromiso con tasa mensual/efectiva anual, vigencia por defecto hoy y cuotas sin número conocido.
- [x] Cálculo automático y ajustes de saldo con origen estimado/confirmado, sin confirmaciones repetidas por cuota ni reescritura de pagos anteriores.
- [x] Otros cargos opcionales plegados en el cálculo automático, sin seguro como campo protagonista; el desglose real manual se conserva como alternativa explícita.
- [x] Modal reutilizable para editar tasa y ajustar el capital pendiente, disponible en el detalle y al registrar un pago; verificar saldo también está disponible al terminar.
- [x] Resumen informativo del compromiso con capital abonado, intereses/cargos pagados, total pagado y capital pendiente; excluir registros corregidos y diferenciar desgloses desconocidos.

El cálculo es una estimación sobre capital con mes comercial 30/360 y tasa mensual efectiva equivalente, no una liquidación universal de bancos. Se conservan intereses pendientes sin capitalizarlos, condiciones por fecha y desglose del pago como instantánea histórica. La modalidad antigua de registrar sin reducir capital sigue disponible explícitamente; no se transforma ningún pago anterior. Sin tasa, el modo automático reduce provisionalmente el capital y deja intereses por confirmar. El ajuste de capital no se suma a capital pagado ni mueve dinero. Auth, Neon y las pruebas con integración real permanecen fuera de esta entrega. Evidencia y límites en CONTEXTO.md y docs/validacion/fase-2/CIERRE.md.

Corrección de tipos de compromiso: se sustituye la clasificación fija por un catálogo de nombres propios, reutilizable y editable dentro del editor. Las reglas del pago se presentan separadas y en lenguaje sencillo; «cadena» no es una opción de tipo ni un término requerido para registrar dinero recibido. Se conserva compatibilidad con nombres libres, códigos e historial anteriores. Crear un tipo no confirma un compromiso; renombrarlo no cambia cálculos ni pagos. La validación final de esta corrección se registra en docs/validacion/fase-2/CIERRE.md.

- [x] Tipos configurables, reutilización y edición sin cambiar reglas financieras. Validación: 126 pruebas correctas en ejecución completa, lint, tipos y build. Puente actualizado en puerto 3002; comprobación táctil emulada del catálogo sin opciones impuestas y captura local inspeccionada e ignorada. Sin commit ni push.

Ajuste visual del acceso, 2026-12-10: composición con mayor presencia, marca y titular, detalle de jardín reutilizable y logo oficial Google; estilos en Tailwind y variantes existentes. Sin cambio de reglas financieras. Alcance y comprobaciones en docs/validacion/fase-4/AUTH.md; pendiente aceptación visual del usuario.


### Núcleo conectado y app vacía · 2026-12-10

Migración 003 aplicada sin semillas sobre Remindme/development: 14 tablas financieras, RLS forzado, rol limitado y operaciones/aplicaciones históricas inmutables. API /api/finance recalcula comandos con estado SQL bloqueado; revisión, idempotencia, auditoría y efectos en una transacción. Los borradores tienen revisión de almacenamiento separada de la revisión financiera. Todas las pantallas autenticadas consumen este proveedor y esperan confirmación del servidor antes de mostrar éxito. Menú de cuenta con avatar/inicial, identidad y cierre de sesión. Exportación JSON propia con importes decimales exactos y auditoría; excluye formularios y pagos sin confirmar.

Fixtures movidos a tests/fixtures; inicializadores ficticios retirados del código del producto, catálogo inaccesible en modo autenticado y 39 HTML/2 JSON antiguos de disenos retirados por solicitud del usuario. Conservados componentes activos, decisiones visuales y documentación de reglas. No se leyó ni importó la hoja personal; no se borraron datos reales ni se migró localStorage. Evidencia y límites en SQL-2.md. No se declara cerrado el QA, la vuelta completa de Google, PWA/notificaciones ni los contratos históricos aún abiertos.


### Recuperación de carga financiera · 2026-12-11

Se reproduce duplicidad de lecturas de foco y se corrige el bloqueo inmediato ante un fallo HTTP transitorio: lectura única en vuelo, reintentos de lectura acotados, protección del estado confirmado y diagnóstico seguro con etapa/código/referencia. No se reenvían pagos automáticamente; respuestas 5xx conservan el sobre idempotente del reintento explícito. Detalle y límites en [LECTURA-1.md](docs/validacion/fase-4/LECTURA-1.md). El origen remoto del intento original no quedó registrado y no se atribuye a Neon sin evidencia. No implica cierre de QA.


### Conciliaciones y sesión · 2026-12-11

Ampliadas fases 3–5 con transferencias históricas por lado, corrección del último pago incluido, antecedentes informativos y salida enlazada única de un pago sin cuenta. Migraciones 004–006 preservan datos y refuerzan referencias/duplicados. Añadida precondición X-Remindme-User para impedir que una pestaña antigua guarde contra otra sesión. Calendario/preferencias recuperados desde SQL y Ajustes accesible desde el menú; guardar preferencias no envía notificaciones.

Puente activo de la entrega: https://ejemplo.trycloudflare.com; origen exacto añadido en Neon Auth y comienzo de Google comprobado. Evidencia y archivos en docs/validacion/fase-4/SQL-3.md. Continúa pendiente la compensación de pagos con movimientos posteriores y la validación física integrada en QA final; no se declaran cerradas las fases completas. Sin importación personal, commit, push o despliegue de producción.


Guíame incorporado al cierre de este bloque: Modal reutilizado, textos por sección y elección dinero/compromisos sin obligación de usar ambos. Validación final: 18 SQL; regresión 160/161 más seis repeticiones correctas del archivo afectado por expectativa errónea; 10 Auth/API antes de añadir la ayuda; siete comprobaciones finales de navegador/ayuda correctas. No equivale a QA integrado del usuario ni cierra la compensación posterior pendiente.

### Correcciones por diferencias · 2026-12-11

Compensación de importe con capital automático, estimación histórica o desglose informado, modal compartido y revisión antes de confirmar. Preserva pagos posteriores, reservas, saldos absolutos y capital verificado; no restaura snapshots globales ni vuelve a descontar una salida asociada. Migración aditiva 007 aplicada sin semillas. Verificación: 46 pruebas de flujos, 19 SQL, 10 Auth/API, build, tipos y lint correctos; revisión UTF-8 sin mojibake. App reiniciada en 3002 y puente conservado. Base continúa con cero cuentas, compromisos y operaciones. Alcance, fallos de preparación resueltos y límites en [CORRECCIONES.md](docs/validacion/fase-4/CORRECCIONES.md). QA físico/integrado y PWA/notificaciones permanecen en sus bloques; sin commit, push ni publicación.

### Sesión y persistencia técnica · 2026-12-11

Corregidas dos carreras: contenido visible mientras se revalida al regresar y respuestas de guardado que podían repoblar memoria después del cierre. Incluye portales de modales/desplegables. Cierre coordinado entre la pestaña, otras pestañas y el proveedor; peticiones de guardado acotadas sin reenvío automático. Verificación final: 51 pruebas de dominio/proveedor/monitor y UI relacionada; 10 Auth/API; un caso SQL nuevo de rollback integral, todos correctos. Nueve casos del monitor repetidos después de corregir la forma JSX de la prueba. Build, tipos, lint y encoding correctos. Reinicio de 3002 y conexión nueva a SQL sin cambiar huellas/conteos; cero cuentas, compromisos y operaciones. Puente conservado. Detalle en [SESION-PERSISTENCIA.md](docs/validacion/fase-4/SESION-PERSISTENCIA.md). Pruebas reales entre dispositivos y Google permanecen para QA final; no se cierra globalmente la fase 4 ni se cargan fixtures en cuentas reales.
