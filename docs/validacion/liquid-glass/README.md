# Afinado de la variante flotante

Fecha: 2026-12-04. Ajuste visual pedido por el usuario, inspirado en [Liquid Glass y materiales de Apple](https://developer.apple.com/design/human-interface-guidelines/materials).

## Cambio

- Transparencia más marcada: opacidad de fondo aproximada de 66 % en claro y 72 % en oscuro, frente a 91 % anterior.
- Blur de 18 a 28 px y saturación del fondo de 1,35.
- Reflejo diagonal suave, borde luminoso y brillo interior para dar volumen.
- Valores centralizados en `tailwind.config.js`; aplicados únicamente por `FloatingNavigation`. El fondo opaco de respaldo se conserva cuando no hay backdrop-filter.
- Clásica y lateral de escritorio conservan sus estilos. Continúan disponibles los controles de comparación; al recargar comienza con Clásica.

Es una interpretación web del acabado solicitado, no una implementación nativa del material óptico de Apple ni una simulación de refracción.

## Archivos

`tailwind.config.js`, `src/components/ui/floating-navigation.tsx` y expectativas del filtro en `tests/design-system.spec.ts`. Roadmap y este reporte actualizados.

## Verificación

- Lint, tipos y compilación correctos.
- `npm run test:ui -- --grep 'comparar barras|alternar barras'`: **5 pruebas aprobadas** sobre el ajuste nuevo. La suite completa de 24 había sido verificada antes de este afinado; no se atribuye una nueva ejecución completa.
- Alternancia, conservación de importe/cuenta/sección, área segura, contenido final accesible y lateral en escritorio correctos.
- Axe sin infracciones detectadas en los cuatro casos claro/oscuro y 390/844 px del ajuste.
- Capturas clara y oscura de 390 px revisadas visualmente.

## Capturas

- [Claro 390](flotante-light-390.png)
- [Oscuro 390](flotante-dark-390.png)
- [Claro horizontal](flotante-light-844.png)
- [Oscuro horizontal](flotante-dark-844.png)

En un fondo uniforme el vidrio se aprecia principalmente por los bordes y la sombra. Al hacer scroll sobre las tarjetas se observa el desenfoque del contenido detrás. Falta revisión del acabado en el iPhone físico del usuario; las comprobaciones del agente usan Edge/Chromium emulado.
