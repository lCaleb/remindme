# Remindme

Nombre de la app: **Remindme**. Stack base: Next.js App Router, TypeScript, React y Tailwind CSS. Destino local: `D:\caleb\Repos\finanzas-personales`.

## Empezar

Requiere Node.js 22.18 o posterior. Las versiones concretas se fijan en `package.json` y `package-lock.json`.

```powershell
npm ci
npm run dev -- --port 3002
```

Abrir http://localhost:3002. La app exige sesión de Neon Auth por defecto: copiar `.env.example` a `.env.local` y configurar `NEON_AUTH_BASE_URL` y `NEON_AUTH_COOKIE_SECRET`. Las credenciales propias de Google se guardan en Neon. `REMINDME_MODE=demo` se reserva al arnés técnico local de pruebas, sin API financiera ni Auth. No usarlo para la app normal; tampoco precarga ejemplos por sí mismo. Sin configuración, el acceso normal permanece cerrado.

## Avisos y revisión

La web y el proceso de avisos se ejecutan por separado. Consultar la [matriz de revisión, operación y despliegue](docs/validacion/REVISION-Y-DESPLIEGUE.md). La comprobación sin envíos es `npm run push:check`. No iniciar un proceso de envío con suscripciones de usuarios sin autorización.

## Comprobaciones

Preparación de PostgreSQL: `npm run db:check` carga `.env.local` y comprueba exclusivamente la base `remindme` de Neon, con certificado TLS y una transacción de solo lectura. Requiere las variables documentadas en `.env.example`. La URL administrativa se reserva para herramientas locales; las APIs usan DATABASE_URL con rol limitado. Las pantallas autenticadas usan PostgreSQL y esperan confirmación del servidor antes de mostrar éxito. Ver [contrato SQL y migraciones](db/README.md) y [checkpoint vigente SQL-3](docs/validacion/fase-4/SQL-3.md). Ver [estado de Neon](docs/validacion/fase-4/NEON.md).

```powershell
npm run lint
npm run typecheck
npm run build
npm run test:ui
npm run test:auth
npm run test:db
```

Las pruebas requieren la compilación previa y Microsoft Edge instalado; abren y cierran su servidor propio. `test:ui` activa explícitamente el demo y no prueba autenticación. `test:auth` usa la configuración real de desarrollo, comprueba protección y el comienzo de OAuth sin seleccionar una cuenta de Google. Para usar Chrome, definir `PLAYWRIGHT_CHANNEL=chrome`.

La app autenticada comienza vacía: `/` muestra Inicio, `/compromisos` el listado y detalle, `/pagos` la revisión/confirmación y `/mi-dinero` cuentas, saldos e historial. Catálogos configurables, condiciones de interés, cuotas, movimientos, reservas y borradores se guardan por usuario en PostgreSQL. Crear una cuenta empieza en cero; actualizar saldo real es un ajuste separado. Las confirmaciones se calculan en servidor con revisión, idempotencia y auditoría transaccionales.

No hay semillas ficticias ni importación automática de localStorage. Los fixtures viven únicamente en `tests/fixtures` y el arnés aislado de navegador. `/componentes` responde 404 en la app autenticada; `/sistema-visual` redirige a Inicio. Mi dinero permite exportar registros propios como JSON exacto con historial; excluye formularios y pagos sin confirmar. Guíame, en el encabezado, ofrece ayuda opcional por sección y permite empezar por dinero o compromisos de forma independiente. La carga de la hoja personal queda para una operación posterior, con mapeo, fechas de corte, conciliación y autorización concretos.

Google está integrado y su inicio OAuth se comprueba sin seleccionar una cuenta. La vuelta completa con una sesión personal, dos dispositivos y la aceptación visual quedan pendientes de QA final; no se presentan como probados. Los casos históricos que aún no tienen contrato permanecen protegidos, no se infieren del capital actual. PWA, envíos reales y despliegue siguen pendientes en el orden del roadmap.

## Documentación y diseño

- [ROADMAP.md](ROADMAP.md): fases y evidencia.
- [CONTEXTO.md](CONTEXTO.md): decisiones actuales.
- `CONTEXTO-ORIGINAL.txt` (solo local): traspaso original, conservado sin modificaciones.
- [disenos/README.md](disenos/README.md): referencia visual vigente y retiro de prototipos.
- [Validación de fase 2](docs/validacion/fase-2/CIERRE.md): recorridos, pruebas y límites de la demostración.
- [Validación de fase 1](docs/validacion/fase-1/README.md): resultados, límites y capturas de móvil/escritorio.

## Tema central y componentes

`tailwind.config.js` es la fuente de colores claros/oscuros, fuentes, tipografía, espacios, radios, sombras y animaciones. Tailwind carga esta configuración mediante `@config` en `src/app/globals.css`.

Clases disponibles: `bg-canvas`, `bg-surface`, `bg-brand`, `bg-secondary`, `text-content`, `text-subtle`, `font-title`, `font-subtitle`, `font-body`, `font-amount`, `text-title`, `text-amount`, `rounded-panel`, `rounded-action`, `bg-panel-glow` y `motion-safe:animate-panel-enter`.

La tipografía usa la misma familia sans serif del prototipo. Inter se utiliza si está disponible; de lo contrario se usa la fuente del sistema. No se descarga una fuente externa en esta base.

Los componentes compartidos viven en `src/components/ui`: `Panel`, `Button`, `Field`, `MoneyInput`, `SelectField`, `SourceSelect`, `DueItem`, `TextField`, `Notice`, `Summary`, `FloatingNavigation`, `NavigationIndicator` y `AppWorkspace`. No duplicar estilos ni formateadores por pantalla.

`MoneyInput` recibe `valueCents` y `onValueChange`: importes en centavos enteros; `null` indica que no hay importe válido. `suggestedCents` se restaura al salir de un campo vacío; cero escrito explícitamente se conserva. El contenedor decide si se permite confirmar cero. Los importes inválidos conservan lo escrito y no mantienen oculto un importe anterior válido. Para cambiar a otro registro o reiniciar una edición inválida, usar una `key` de registro/revisión como en el catálogo.

Los campos monetarios aplican formato COP mientras se escribe, manteniendo la posición del cursor, la coma decimal y los ceros de centavos durante la edición. `formatMoneyInput` en `src/lib/money.ts` devuelve texto de presentación, centavos numéricos y selección; `MoneyInput` entrega únicamente `number | null` al formulario. Ejemplo: `85000,50` se ve como `$ 85.000,50` y se guarda como `8500050` centavos. No convertir la máscara con `Number()` ni guardar el string con símbolo/separadores. Pegados ambiguos o con más de dos decimales se rechazan, sin truncar importes.

En «Cuotas programadas», `InstallmentPlanner` configura número, frecuencia, fecha inicial e importe base en un único panel. Quincenal significa dos días de cada mes; «Cada 14 días» es otra frecuencia. `generateInstallments` genera fechas semanales, mensuales o quincenales y conserva el día mensual original al pasar por meses cortos. La configuración se pliega al aplicar; el resumen y el detalle plegado se reutilizan en revisión y consulta. Para valores distintos se ajusta una cuota o un rango con un solo editor, sin crear un formulario por cuota. Con valores diferentes, el botón «Definir valores diferentes» abre directamente el paso «Valores de tus cuotas». La advertencia al rehacer aparece solo si se perderán fechas o importes particulares, no por cambiar de opción o preparar cuotas uniformes. Los compromisos con pagos mantienen la protección de cuotas y modalidad.

Los centavos no nulos se muestran con dos dígitos también fuera del campo: `$ 500.000,50` corresponde a `50000050` centavos, conservando exactamente el mismo valor.

`SourceSelect` permite efectivo/cuentas y la opción sin descuento mediante `SelectField`: desplegable propio con Radix, tema central, teclado, Escape y restauración de foco; el fondo se vuelve inerte mientras está abierto. La API es `value` + `onValueChange`, no un evento de select nativo. En pantallas pequeñas se muestran opciones de al menos 48 px y texto de 16 px; la lista se recorre con el dedo, sin flechas que resten espacio. La altura máxima limita todo el menú. El fondo atenuado permite cerrar con un toque fuera sin cambiar el valor ni activar controles de la página. Al salir se restauran el foco y la interacción del fondo; la apertura usa una transición breve de opacidad, sin mover las opciones.

`Summary` tiene distribución de filas o columnas. `FloatingNavigation` y `NavigationItems` comparten destinos y enlaces a las pantallas financieras; en el catálogo se conserva la selección local de muestra. `desktopSidebar` conserva el lateral desde `lg`. `AppWorkspace` organiza encabezado, navegación, contenido y columna secundaria. Los componentes visuales no ejecutan pagos. `src/components/finance` comparte las reglas de `src/lib/demo-finance.ts` con el servidor (nombre técnico histórico). El proveedor autenticado envía intenciones; nunca confirma saldos propuestos por el navegador. Contratos en `docs/modelo/CONTRATO-SERVIDOR.md`.

Dentro de `AppWorkspace`, la barra móvil queda fija abajo. Su altura real se mide para reservar espacio al final y ajustar el desplazamiento de campos; el área segura se centraliza en Tailwind y se habilita con `viewport-fit=cover`. El scroll sigue siendo el del documento. Desde `lg` se libera esa reserva y la navegación vuelve al lateral. Evidencia: [barra móvil](docs/validacion/barra-movil/README.md).

La navegación elegida es **Flotante con vidrio**, con tinte verde salvia y burbuja deslizante. La clásica y el comparador se retiraron por decisión del usuario. En escritorio se mantiene el lateral sólido. Las referencias de comparación anteriores se conservan solo como historial documental.

`NavigationIndicator` añade una única burbuja deslizante a la flotante; evita que el relleno aparezca de golpe en cada botón. La transición horizontal y la deformación breve son CSS configurado en Tailwind, sin librería adicional. Con movimiento reducido el cambio es inmediato. Ver [transición y material de vidrio](docs/validacion/transicion-vidrio/README.md).

Referencias técnicas: [instalación de Next.js](https://nextjs.org/docs/app/getting-started/installation) y [directiva @config de Tailwind](https://tailwindcss.com/docs/functions-and-directives#config).

## Límites actuales

Los HTML de mockups fueron retirados; las decisiones visuales se conservan en `disenos/README.md`. Las restricciones funcionales y comprobaciones pendientes del producto están documentadas en ROADMAP.md y SQL-2.md.

El nombre visible se centraliza en `src/config/app.ts`. Se conserva el nombre técnico de la carpeta y del paquete. No publicar, importar datos reales ni configurar servicios externos fuera de la fase acordada.

Las capturas de validación nunca se versionan. Se generan solo ante fallos o para revisión visual local necesaria; no como salida automática de pruebas exitosas. Reglas en `.gitignore` y `AGENTS.md`; detalles en `docs/validacion/README.md`.
