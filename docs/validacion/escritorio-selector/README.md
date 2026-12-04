# Ajuste de escritorio y selector propio

Fecha: 2026-12-04. Estado: implementado y verificado localmente; publicado para revisión temporal en el servidor ya solicitado por el usuario, sin despliegue de producción.

## Escritorio

- `AppWorkspace` reutilizable con encabezado horizontal y una sola navegación que pasa al lateral a partir de `lg` (1024 px).
- Contenedor de hasta 100 rem y columnas proporcionadas; el formulario conserva un ancho máximo de lectura. Anchos y distribución centralizados en Tailwind.
- Catálogo adaptado al espacio de escritorio, sin construir todavía las pantallas financieras de fase 2.
- Pruebas de composición, accesibilidad y desbordamiento en claro/oscuro a 320, 390, 1024, 1280 y 1920 px.
- Composición móvil de encabezado, panel, cuotas y navegación comparada píxel por píxel con la captura previa: idéntica en los primeros 850 px de la vista de 390 px, antes del formulario. El selector sí cambia por petición explícita.
- El usuario reportó aprobación en su iPhone antes de este cambio; no se atribuye esa prueba al agente. Falta su revisión del selector nuevo en el dispositivo.

## Selector propio

- `SelectField` es la pieza genérica y `SourceSelect` la adapta a efectivo/cuentas/sin descuento.
- Menú de Remindme con colores, bordes y animación del tema; no abre el menú nativo del navegador. Radix gestiona selección y foco; `aria-hidden` aporta el aislamiento inerte del fondo, reutilizando una dependencia del mismo conjunto.
- Comprobados ratón, apertura con teclado, desplazamiento a la última opción con End, Enter, Escape, retorno de foco y clic exterior. El menú se ajusta al ancho y espacio disponible.
- Axe sin infracciones detectadas con menú abierto en claro/oscuro a 320 y 1920 px.
- Se eliminó el fundido de opacidad del menú para conservar contraste durante la animación. Se usa la animación de transformación ya existente.
- Los tests esperan que el menú reciba foco antes de enviar las siguientes teclas o el clic externo; no se usan esperas temporales arbitrarias.

## Comprobaciones

- `npm run lint`, `npm run typecheck` y `npm run build`: correctos.
- 13 pruebas de formato, composición y controles correctas en la ejecución completa. Tras ajustar la sincronización del test con el foco de apertura, las 4 pruebas específicas de selector pasaron con `npm run test:ui -- --grep 'selector propio'`. Las 17 pruebas definidas quedaron verificadas sobre el mismo código de aplicación.
- Servidor propio reiniciado con la compilación nueva; URL local y túnel existente responden 200. No se reinició ni sustituyó el túnel.
- Texto revisado sin mojibake. No se ejecutaron operaciones sobre datos financieros reales.

## Evidencia visual

- [Escritorio 1920](escritorio-1920.png)
- [Móvil 390](movil-390.png)
- [Selector claro 320](selector-light-320.png)
- [Selector oscuro 320](selector-dark-320.png)
- [Selector claro 1920](selector-light-1920.png)
- [Selector oscuro 1920](selector-dark-1920.png)

Revisadas directamente capturas de escritorio oscuro a 1280 y 1920 px, incluyendo el menú abierto. Validación de móvil por pruebas de navegador y comparación de imagen con la referencia previa. No es una certificación completa de accesibilidad ni una prueba de Safari físico.

## Archivos de implementación

`src/components/ui/app-workspace.tsx`, `app-navigation.tsx`, `select-field.tsx`, `source-select.tsx`, `src/components/design-system/component-preview.tsx`, `tailwind.config.js`, `tests/design-system.spec.ts`, `package.json` y `package-lock.json`. También se actualizaron README, contexto y roadmap.
