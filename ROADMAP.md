# Roadmap del proyecto

Fecha de inicio: 2026-12-04. Nombre de la app: **Remindme**.

## Acuerdo de ejecución

Primero se construyen las pantallas con datos ficticios y componentes reutilizables. Después se integran autenticación, Neon y PostgreSQL. No se importan saldos reales ni se despliega sin revisar la fase correspondiente con el usuario.

Una casilla se marca solo con evidencia. Diseño aprobado, código implementado, comprobación local y aceptación del usuario son estados distintos.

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

- [ ] Inicio: compromisos fijados, próximos pagos y cuentas; sin gráficas.
- [ ] Compromisos: listado, detalle, calendario e historial; tipos comunes y personalizados.
- [ ] Crear/editar compromiso: pago único, cuotas explícitas o recurrencia, varios días al mes, fin opcional y excepciones.
- [ ] Distinguir deuda, cadena y ahorro: saldo pendiente, aportes/desembolso y acumulado/meta respectivamente.
- [ ] Registrar pago menor, exacto o mayor; restaurar el sugerido al abandonar un campo vacío.
- [ ] Banco: mostrar capital, intereses y cargos editables; permitir desglose pendiente y abono a capital confirmado.
- [ ] Repartir un pago entre compromisos con una sola salida de dinero.
- [ ] Elegir efectivo, cuenta o registrar sin afectar saldos; no exigir ingresos previos.
- [ ] Saldo insuficiente: actualizar antes de pagar o continuar con saldo visible $0; guardar diferencia sin cobrarla contra ingresos futuros.
- [ ] Actualizar saldo real como ajuste separado de ingresos y gastos.
- [ ] Mi dinero: cuentas, efectivo, ingresos, gastos, categorías y transferencias propias.
- [ ] Ingreso seguido de reparto opcional: reservar o confirmar pagos; saldo en cuenta separado del disponible libre.
- [ ] Borradores recuperables: nunca afectan cuotas, cuentas ni avisos antes de confirmar; revisar fecha y cambios al volver.
- [ ] Confirmación, historial y correcciones auditables; reintentos sin pagos duplicados.
- [ ] Contrapartes y datos de pago reutilizables; copiar no confirma un pago.
- [ ] Avisos y ajustes: pantallas de configuración, sin simular envío real.

Verificación: recorrer los flujos en móvil y escritorio; saldos y cuotas coherentes con datos de ejemplo; no marcar como terminado lo que solo existe en los prototipos HTML.

## Fase 3 — Modelo de datos y contratos

- [ ] Cerrar entidades, propiedad por usuario y reglas para compromisos, cuotas, desembolsos, operaciones, aplicaciones, cuentas, conciliaciones, reservas y avisos.
- [ ] Guardar importes con precisión decimal; definir moneda, fechas locales y zona horaria.
- [ ] Verificar en papel y pruebas de dominio: reparto, anticipo parcial/total, descuento cruzado y conciliación sin doble conteo.
- [ ] Definir idempotencia, transacciones, correcciones e historial auditable.
- [ ] Definir cómo una diferencia de saldo se concilia al aparecer movimientos históricos ya contenidos en el ajuste.

Verificación: ejemplos con resultados esperados y contratos acordados antes de escribir migraciones o conectar datos reales.

## Fase 4 — Google, Neon Auth y PostgreSQL

- [ ] Verificar documentación vigente y compatibilidad de Neon Auth con Google y Next.js.
- [ ] Configurar autenticación y limitar el acceso inicial a la cuenta autorizada.
- [ ] Crear/configurar Neon con secretos solo en servidor y variables fuera de Git.
- [ ] Elegir acceso SQL y patrón de migraciones tras cerrar el esquema; no instalar varias alternativas.
- [ ] Aplicar propiedad por usuario y validaciones del servidor en toda operación.
- [ ] Persistir pagos repartidos y movimientos de forma atómica e idempotente.
- [ ] Persistir borradores, conciliaciones, reservas y correcciones.

Verificación: usuario no autorizado rechazado; datos aislados; reintentos y fallos no dejan operaciones parciales; saldos calculados y confirmados diferenciados.

## Fase 5 — PWA y notificaciones

- [ ] Instalación en iPhone y uso desde navegador Android.
- [ ] Avisos independientes de vencimiento e inactividad; herencia y excepción por compromiso.
- [ ] Inactividad: primer aviso a los 46 días por defecto, plazo/frecuencia editables y opción de apagar.
- [ ] Ejecución programada en servidor, control de duplicados y lectura del estado confirmado.
- [ ] Revisar conectividad limitada y comportamiento frente a cierre/reapertura de la PWA.
- [ ] Verificar recepción real con la PWA cerrada en iPhone.

Verificación: evidencia del dispositivo y del envío real. Un borrador no paga cuotas ni cancela sus avisos.

## Fase 6 — Carga inicial, exportación y despliegue

- [ ] Recuperar/exportar y verificar el XLSX original con sus siete pestañas; conservar Google Sheets intacto.
- [ ] Confirmar fecha de corte y fecha individual de cada saldo; distinguir estimados de confirmados.
- [ ] Preparar mapeo y carga inicial sin duplicados ni descontar historia ya reflejada en el saldo.
- [ ] Exportar registros conservando precisión y trazabilidad.
- [ ] Verificar cuotas/costos vigentes de Vercel, Neon, Auth y ejecución programada.
- [ ] Revisar respaldo, acceso, variables y aceptación antes del despliegue.
- [ ] Desplegar tras autorización y comprobar los flujos reales.

Verificación: importación conciliada, exportación legible y evidencia del entorno desplegado. Compilación local no equivale a preparación para producción.

## Después del MVP

- [ ] Presupuesto por quincenas y fechas de cobro; flujo proyectado y dinero comprometido.
- [ ] Simulaciones de abonos/amortización, patrimonio y evolución de deuda.
- [ ] Importación revisada de extractos/comprobantes, Atajos de iOS y captura autorizada en Android.
- [ ] Extender a más usuarios cuando se necesite, sin mezclar sus datos.

## Registro de avances, fallos y pendientes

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

El usuario autorizó terminar la fase 1; quedó implementada y verificada localmente. El catálogo de componentes no se considera una pantalla financiera de fase 2 ni confirma operaciones. Siguiente paso propuesto: Inicio con datos ficticios. Auth, Neon y SQL no se configuraron.

Autorizado: roadmap, archivo de diseños y contexto, creación del proyecto e instalación del stack base. El desarrollo de pantallas seguirá las fases anteriores. Auth, Neon, SQL, importación y despliegue se mantienen pendientes; esta entrega no los configura.
