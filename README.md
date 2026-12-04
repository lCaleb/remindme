# Remindme

Nombre de la app: **Remindme**. Stack base: Next.js App Router, TypeScript, React y Tailwind CSS. Destino local: `D:\caleb\Repos\finanzas-personales`.

## Empezar

Requiere Node.js 22.18 o posterior. Las versiones concretas se fijan en `package.json` y `package-lock.json`.

```powershell
npm ci
npm run dev
```

Abrir http://localhost:3000. Si el puerto está ocupado, Next.js informa el elegido. No se necesitan variables de entorno para esta fase.

## Comprobaciones

```powershell
npm run lint
npm run typecheck
npm run build
npm run test:ui
```

`test:ui` requiere la compilación previa y Microsoft Edge instalado; abre y cierra un servidor de prueba propio. Para usar Chrome, definir la variable de entorno `PLAYWRIGHT_CHANNEL=chrome`.

La página inicial verifica la base visual; todavía no es la pantalla funcional de Inicio. El catálogo `/sistema-visual` permite revisar los componentes terminados en fase 1. Auth, conexión SQL, PWA, avisos y despliegue siguen pendientes.

## Documentación y diseño

- [ROADMAP.md](ROADMAP.md): fases y evidencia.
- [CONTEXTO.md](CONTEXTO.md): decisiones actuales.
- [CONTEXTO-ORIGINAL.txt](CONTEXTO-ORIGINAL.txt): traspaso original, conservado sin modificaciones.
- [disenos/README.md](disenos/README.md): pantallas, prototipos y alternativas.
- [Validación de fase 1](docs/validacion/fase-1/README.md): resultados, límites y capturas de móvil/escritorio.

## Tema central y componentes

`tailwind.config.js` es la fuente de colores claros/oscuros, fuentes, tipografía, espacios, radios, sombras y animaciones. Tailwind carga esta configuración mediante `@config` en `src/app/globals.css`.

Clases disponibles: `bg-canvas`, `bg-surface`, `bg-brand`, `bg-secondary`, `text-content`, `text-subtle`, `font-title`, `font-subtitle`, `font-body`, `font-amount`, `text-title`, `text-amount`, `rounded-panel`, `rounded-action`, `bg-panel-glow` y `motion-safe:animate-panel-enter`.

La tipografía usa la misma familia sans serif del prototipo. Inter se utiliza si está disponible; de lo contrario se usa la fuente del sistema. No se descarga una fuente externa en esta base.

Los componentes compartidos viven en `src/components/ui`: `Panel`, `Button`, `Field`, `MoneyInput`, `SelectField`, `SourceSelect`, `DueItem`, `Notice`, `Summary`, `FloatingNavigation`, `NavigationIndicator` y `AppWorkspace`. No duplicar estilos ni formateadores por pantalla.

`MoneyInput` recibe `valueCents` y `onValueChange`: importes en centavos enteros; `null` indica que no hay importe válido. `suggestedCents` se restaura al salir de un campo vacío; cero escrito explícitamente se conserva. El contenedor decide si se permite confirmar cero. Los importes inválidos conservan lo escrito y no mantienen oculto un importe anterior válido. Para cambiar a otro registro o reiniciar una edición inválida, usar una `key` de registro/revisión como en el catálogo.

`SourceSelect` permite efectivo/cuentas y la opción sin descuento mediante `SelectField`: desplegable propio con Radix, tema central, teclado, Escape y restauración de foco; el fondo se vuelve inerte mientras está abierto. La API es `value` + `onValueChange`, no un evento de select nativo.

`Summary` tiene distribución de filas o columnas. `FloatingNavigation` y `NavigationItems` comparten destinos, enlaces y selección local de muestra; los destinos financieros se implementarán en fase 2. `desktopSidebar` conserva el lateral desde `lg`. `AppWorkspace` organiza encabezado, navegación, contenido y columna secundaria. Los componentes visuales no ejecutan pagos.

Dentro de `AppWorkspace`, la barra móvil queda fija abajo. Su altura real se mide para reservar espacio al final y ajustar el desplazamiento de campos; el área segura se centraliza en Tailwind y se habilita con `viewport-fit=cover`. El scroll sigue siendo el del documento. Desde `lg` se libera esa reserva y la navegación vuelve al lateral. Evidencia: [barra móvil](docs/validacion/barra-movil/README.md).

La navegación elegida es **Flotante con vidrio**, con tinte verde salvia y burbuja deslizante. La clásica y el comparador se retiraron por decisión del usuario. En escritorio se mantiene el lateral sólido. Las referencias de comparación anteriores se conservan solo como historial documental.

`NavigationIndicator` añade una única burbuja deslizante a la flotante; evita que el relleno aparezca de golpe en cada botón. La transición horizontal y la deformación breve son CSS configurado en Tailwind, sin librería adicional. Con movimiento reducido el cambio es inmediato. Ver [transición y material de vidrio](docs/validacion/transicion-vidrio/README.md).

Referencias técnicas: [instalación de Next.js](https://nextjs.org/docs/app/getting-started/installation) y [directiva @config de Tailwind](https://tailwindcss.com/docs/functions-and-directives#config).

## Límites actuales

Los diseños en `disenos/` son referencias locales; no están en `public/` ni se incluyen como rutas publicadas. Los prototipos usan datos de ejemplo y no equivalen a persistencia real. Sus archivos HTML exportados pueden necesitar Internet para cargar el runtime visual y los iconos.

El nombre visible se centraliza en `src/config/app.ts`. Se conserva el nombre técnico de la carpeta y del paquete. No publicar, importar datos reales ni configurar servicios externos fuera de la fase acordada.

Las capturas de validación nunca se versionan. Se generan solo ante fallos o para revisión visual local necesaria; no como salida automática de pruebas exitosas. Reglas en `.gitignore` y `AGENTS.md`; detalles en `docs/validacion/README.md`.
