# Fase 1 — Tema y componentes

Fecha: 2026-12-04. Estado: implementada y verificada localmente.

## Qué se entregó

- Tema central en `tailwind.config.js`, conservando Jardín de luz con el tema de Luz con raíces.
- Componentes en `src/components/ui`: Panel, Button, Field, MoneyInput, SourceSelect, DueItem, Notice, Summary y AppNavigation.
- `src/lib/money.ts`: formato COP y entrada de importes en centavos enteros. Coma decimal, punto de miles, cero explícito y rechazo de texto inválido/ambiguo o fuera de precisión segura.
- Catálogo interactivo en `/sistema-visual`; la página inicial enlaza al catálogo. Usa datos ficticios y no registra pagos reales.
- Playwright y axe como dependencias exclusivas de desarrollo.

## Comprobaciones técnicas

`npm run lint`, `npm run typecheck`, `npm run build` y `npm run test:ui` completados correctamente.

9 pruebas en Microsoft Edge mediante Playwright:

1. Entrada de importes, precisión decimal, vacío, cero, textos ambiguos y límite entero seguro.
2–7. Tema claro y oscuro a 320, 390 y 1280 px: sin desbordamiento horizontal, panel de esquinas opuestas, importe legible y sin animación bajo movimiento reducido. Axe con reglas WCAG 2 A/AA y 2.1 AA sin infracciones detectadas en estas muestras.
8. Campo monetario: restauración de la cuota sugerida al vaciar y salir, conservación del cero explícito, centavos y bloqueo de confirmación ante entrada inválida.
9. Origen efectivo/sin cuenta, aviso, foco visible, confirmación y navegación con teclado. Cambiar un token de marca actualiza simultáneamente el botón y la navegación.

Los servidores temporales de comprobación fueron detenidos. `npm run test:ui` levanta y detiene su propio servidor en el puerto 3218; requiere ejecutar `npm run build` antes y tener Microsoft Edge instalado. Se puede seleccionar Chrome con `PLAYWRIGHT_CHANNEL=chrome` en el entorno.

## Revisión visual y evidencia

Revisión visual directa de las capturas finales de móvil claro a 390 px y escritorio oscuro a 1280 px, además de revisión previa de la composición a 320 px. Se contrastaron panel, luz suave, título dentro del panel, símbolo orgánico, resumen de dos columnas y controles con la referencia aprobada.

- [Claro 320](sistema-light-320.png)
- [Claro 390](sistema-light-390.png)
- [Claro 1280](sistema-light-1280.png)
- [Oscuro 320](sistema-dark-320.png)
- [Oscuro 390](sistema-dark-390.png)
- [Oscuro 1280](sistema-dark-1280.png)

## Hallazgos resueltos

- El texto secundario del tema claro pasó de `#65796e` a `#5c6f64` para alcanzar el contraste requerido sobre el fondo; los colores de marca y la dirección visual se conservan.
- El campo ya no reformatea al tomar foco: evita interferir con la sustitución del importe por cero. El formato se aplica al salir.
- El tamaño del campo monetario dejó de competir con el tamaño base del campo genérico.
- Se evitó una región accesible duplicada con el mismo nombre y se reservó espacio para que el brote no se cruce con el título.

## Límites y siguiente revisión

Esto no certifica toda la accesibilidad de la aplicación. No se probó lector de pantalla, Safari ni iPhone físico. Los tamaños móviles fueron emulados en Chromium/Edge. El catálogo muestra componentes, no el flujo financiero completo ni persistencia.

La validación funcional de cuotas, bancos, reparto y borradores corresponde a fases posteriores. Para revisión manual del usuario: abrir `/sistema-visual`, recorrer con Tab/Enter, cambiar origen y probar un importe vacío, uno con centavos y cero.
