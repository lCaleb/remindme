# Comparación de barras móviles

Fecha: 2026-12-04. Dos alternativas para revisión del usuario; ninguna decisión definitiva nueva.

## Variantes y alcance

- **Clásica**: `AppNavigation`, fija al borde inferior y fondo sólido actual.
- **Flotante con vidrio**: `FloatingNavigation`, cápsula separada de los bordes, transparencia sutil, desenfoque y sombra; respaldo opaco sin soporte de backdrop-filter.
- `NavigationItems` centraliza destinos, acciones, estado activo, etiquetas y enlaces. No se duplica lógica ni se crean pantallas financieras.
- En `/sistema-visual`, los botones de comparación están sobre el panel principal. Solo se monta una barra a la vez. Cambiar no reinicia el importe, la cuenta ni la sección seleccionada. Se puede volver a alternar.
- `AppWorkspace` mantiene su medición de altura para reservar el espacio correcto al cambiar de variante. Las dos respetan área segura y el contenido final puede desplazarse por encima.
- En escritorio ambas se presentan como el lateral sólido existente. No se cambió la navegación de escritorio por una cápsula inferior.
- La referencia a Instagram/Facebook se usa como inspiración verbal, no como afirmación de réplica exacta de sus interfaces o de una imagen previa no disponible en esta petición.

## Archivos

`src/components/ui/floating-navigation.tsx`, `navigation-items.tsx`, `app-navigation.tsx`, `src/components/design-system/component-preview.tsx`, `tailwind.config.js` y `tests/design-system.spec.ts`; README, contexto y roadmap actualizados. No se modificaron los diseños HTML históricos ni se agregaron dependencias.

## Verificación

- Lint, tipos y compilación correctos.
- **24 pruebas aprobadas**: 19 existentes y 5 nuevas para comparación.
- Claro/oscuro y 390 × 844 / 844 × 390: cambiar a flotante, volver a clásica y cambiar nuevamente; una sola navegación, estado preservado, ancho contenido, radio de cápsula, desenfoque activo, área segura inferior simulada de 34 px, último contenido visible y ausencia de desbordamiento horizontal.
- Accesibilidad automática con axe sin infracciones detectadas en las cuatro combinaciones nuevas.
- Comparación en escritorio a 1280 px: una sola navegación lateral y sin desenfoque.
- Revisión visual directa de las capturas de la variante flotante a 390 px en claro y oscuro.

## Capturas

- [Flotante clara 390](flotante-light-390.png)
- [Flotante oscura 390](flotante-dark-390.png)
- [Flotante clara horizontal](flotante-light-844.png)
- [Flotante oscura horizontal](flotante-dark-844.png)

## Límites y prueba manual

Pruebas en Edge/Chromium con tamaños móviles, no en Safari físico. En el iPhone conviene alternar ambas, hacer scroll y abrir/cerrar el teclado. La selección del catálogo se mantiene durante la sesión de la página; al recargar comienza con Clásica. El vidrio es sutil sobre fondo uniforme y se aprecia más al pasar contenido por detrás.

El usuario debe elegir la variante que prefiera. No se guardó como preferencia de cuenta, no hubo commit ni push, ni se añadió autenticación o persistencia.
