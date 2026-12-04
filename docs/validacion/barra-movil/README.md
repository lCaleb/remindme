# Barra móvil fija

Fecha: 2026-12-04. Ajuste de fase 1 autorizado antes de empezar fase 2.

## Cambio

Una sola navegación: fija al borde inferior por debajo de 1024 px y lateral en escritorio. Conserva los colores actuales y fondo sólido; no se añadió vidrio ni transparencia.

`AppWorkspace` mide la altura real con `ResizeObserver` y reserva esa altura más 2 rem al final. Tailwind centraliza el cálculo, el área segura y la reserva inicial antes de medir. `viewport-fit=cover` habilita el área segura del dispositivo. El documento mantiene su scroll normal; `scroll-padding-bottom` ayuda a desplazar campos y anclas por encima de la barra.

## Archivos

- `src/components/ui/app-workspace.tsx`: posición adaptativa y medición con limpieza al desmontar.
- `src/components/ui/app-navigation.tsx`: espacio seguro inferior/lateral con el tema actual.
- `tailwind.config.js`: tokens de área segura y espacio de navegación.
- `src/app/globals.css`: margen inferior de desplazamiento.
- `src/app/layout.tsx`: configuración de viewport.
- `tests/design-system.spec.ts`: scroll, foco, reserva y posición.
- Roadmap, contexto y README actualizados.

## Evidencia

- Lint, tipos y compilación correctos.
- Suite de 19 pruebas aprobada: incluye los casos anteriores de escritorio, temas, selector y teclado, más dos pruebas específicas de barra fija.
- Pruebas nuevas a 390 × 844 y 844 × 390: barra anclada abajo después del scroll, área segura inferior simulada de 34 px, último aviso completamente por encima de la barra, reserva suficiente y campo monetario desplazable por encima de ella. La navegación sigue respondiendo a la selección.
- Composición de escritorio y accesibilidad automática comprobadas en la misma suite; barra lateral desde 1024 px.
- Revisión visual de las capturas de scroll final en orientación vertical y horizontal.
- [Vertical 390](barra-fija-390.png)
- [Horizontal 844](barra-fija-844.png)

## Revisión pendiente en dispositivo

No se simuló el teclado de iOS: se comprobó foco y desplazamiento del campo en navegador. En el iPhone real conviene abrir el importe, mostrar/cerrar el teclado, girar la pantalla y llegar al final para confirmar el comportamiento de Safari/PWA y el área segura física. La prueba previa de iPhone fue del usuario y anterior a este ajuste.

No cambia reglas financieras, ni confirma pagos, ni inicia fase 2. No se hizo commit ni push de esta modificación.
