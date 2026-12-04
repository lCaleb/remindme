# Transición horizontal y vidrio más transparente

Fecha: 2026-12-04. Refinamiento de la variante flotante pedido por el usuario.

## Implementación

- `NavigationIndicator` es una pieza reutilizable. La capa exterior conserva el mismo elemento mientras cambia la selección: así se interpola la posición horizontal. Una capa interior se estira levemente y recupera su forma.
- Los destinos y el índice de selección se derivan del mismo listado en `navigation-items.tsx`.
- Duración de 480 ms, curva de movimiento, desplazamiento entre columnas, ancho, deformación, colores y sombras centralizados en `tailwind.config.js`.
- Con `prefers-reduced-motion: reduce` no se aplica la transición ni la deformación.
- El fondo de la flotante baja de aproximadamente 66/72 % a 44/50 % de opacidad en claro/oscuro. El seleccionado deja de tener un bloque sólido: usa un material translúcido con borde y reflejo. Desenfoque y saturación de la versión anterior se conservan.
- Los botones mantienen etiquetas, foco y selección accesibles. El indicador es decorativo, está oculto a lectores de pantalla y no intercepta clics.
- En escritorio el indicador se oculta y el lateral mantiene su estado sólido habitual. La clásica se conserva para comparar.

## Archivos

`src/components/ui/navigation-indicator.tsx`, `navigation-items.tsx`, `floating-navigation.tsx`, `tailwind.config.js`, `tests/design-system.spec.ts`, README y roadmap.

## Comprobaciones

- `npm run lint`, `npm run typecheck` y `npm run build`: correctos.
- `npm run test:ui`: **26 pruebas aprobadas**.
- La prueba de movimiento toma doce muestras por requestAnimationFrame y encuentra posiciones intermedias entre Inicio y Mi dinero; comprueba llegada al destino y regreso. No se verifica solo un salto entre extremos.
- Movimiento reducido: transición de 0 s, sin deformación; indicador alineado con Compromisos antes y después de cambiar a orientación horizontal.
- Regresión de selector, teclado, variantes, área segura, reserva de espacio, estado del formulario, contrastes automáticos y lateral correcta.
- Capturas finales de la flotante a 390 px en claro y oscuro revisadas directamente.

## Capturas

- [Oscuro 390](flotante-dark-390.png)
- [Claro 390](flotante-light-390.png)
- [Indicador tras desplazarse](indicador-vidrio-390.png)
- [Oscuro horizontal](flotante-dark-844.png)
- [Claro horizontal](flotante-light-844.png)

La animación debe revisarse en la página interactiva; una captura solo muestra su aspecto final. Pruebas en Edge/Chromium, no en iPhone físico. La selección del catálogo todavía no cambia páginas financieras reales. No se hizo commit ni push.
