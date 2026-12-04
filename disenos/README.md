# Diseños y pantallas

Fecha de archivo: 2026-12-04.

## Referencia aprobada

**Jardín de luz con el tema de Luz con raíces.** Conserva la estructura orgánica y el título dentro del panel, con la paleta, luz ambiental y tipografía sans serif elegidas. El nombre elegido posteriormente es **Remindme**. Los HTML históricos conservan el encabezado provisional para preservar las referencias originales.

- Abrir [index.html](index.html) para navegar por las pantallas.
- [Inicio aprobado](inicio-aprobado.html).
- [Flujo de pago completo](flujo-pago-completo.html): prototipo navegable con datos de ejemplo.

Estos archivos conservan el trabajo visual de la conversación. No equivalen a rutas Next.js implementadas ni prueban persistencia en servidor, funcionamiento offline o envío de notificaciones. Las exportaciones usan el contenedor standalone de la herramienta de visualización; algunos recursos/iconos requieren Internet.

## Pantallas guardadas por separado

| Archivo | Contenido |
| --- | --- |
| [01-inicio.html](pantallas/01-inicio.html) | Inicio con cuentas y próximos pagos. |
| [02-elegir-compromiso.html](pantallas/02-elegir-compromiso.html) | Seleccionar un compromiso. |
| [03-importe-y-origen.html](pantallas/03-importe-y-origen.html) | Importe editable y cuenta/efectivo/sin descuento. |
| [04-revisar-pago.html](pantallas/04-revisar-pago.html) | Aplicación a cuotas y saldo resultante antes de confirmar. |
| [05-saldo-insuficiente.html](pantallas/05-saldo-insuficiente.html) | Actualizar saldo o continuar en cero. |
| [06-actualizar-saldo.html](pantallas/06-actualizar-saldo.html) | Saldo real antes del pago. |
| [07-pago-confirmado.html](pantallas/07-pago-confirmado.html) | Resultado de un abono con anticipo. |
| [08-cuentas-y-efectivo.html](pantallas/08-cuentas-y-efectivo.html) | Saldos e historial después del pago. |
| [09-compromisos.html](pantallas/09-compromisos.html) | Compromisos después del abono. |
| [10-retomar-borrador.html](pantallas/10-retomar-borrador.html) | Registro a medias sin efecto financiero. |
| [11-cuota-bancaria.html](pantallas/11-cuota-bancaria.html) | Cuota bancaria con capital, intereses y cargos. |
| [12-pago-repartido.html](pantallas/12-pago-repartido.html) | Un pago aplicado a varias cadenas. |
| [13-sin-descontar-saldo.html](pantallas/13-sin-descontar-saldo.html) | Confirmar sin modificar cuentas. |

Cada pantalla comienza con un estado de ejemplo propio y permite continuar el prototipo. `inventario.json` relaciona cada exportación con su fragmento fuente en `fuentes/`.

## Evolución conservada

- `originales/`: los seis fragmentos HTML existentes en la conversación, copiados sin modificación; SHA-256 verificado durante el archivo.
- `evolucion/`: cuatro exportaciones navegables de alternativas anteriores. Son referencias históricas, no decisiones adicionales aprobadas.
- `luz-raices-panel.html` corresponde al intento anterior a la aclaración del usuario; no es el diseño elegido.

No hay capturas, logotipos definitivos ni XLSX en este archivo de diseños. La exportación del libro de siete pestañas sigue pendiente para la fase de carga inicial.

## Comprobación recomendada

Abrir el índice en navegador y revisar las pantallas en móvil/escritorio. El HTML fue exportado y comprobado estructuralmente; la aprobación en conversación corresponde a los prototipos mostrados allí, no a una revisión visual adicional de cada exportación local.
