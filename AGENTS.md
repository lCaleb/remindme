# Reglas del proyecto

Antes de modificar código, buscar componentes, hooks, servicios, helpers y patrones equivalentes. Reutilizar lo existente y explicar brevemente el flujo y archivos involucrados antes de editar.

Mantener cambios pequeños y dentro del alcance autorizado. No introducir refactors masivos, dependencias duplicadas ni sustituciones de reglas sin explicar su impacto.

## Fuente de verdad

- `ROADMAP.md`: fases, criterios de verificación, avances, fallos y próximos pasos. Marcar solo lo verificado.
- `CONTEXTO.md`: decisiones funcionales y visuales.
- `disenos/README.md`: identidad visual aprobada y retiro autorizado de los HTML de prototipos. Las pantallas reales y componentes son la referencia implementada.

## Tema y reutilización

- Centralizar colores, fuentes, tipografía, espacios, radios, sombras y animaciones en `tailwind.config.js`.
- `src/app/globals.css` carga Tailwind, su configuración y reglas globales mínimas; no duplicar allí la paleta ni estilos de pantallas.
- Usar clases semánticas y componentes de `src/components/ui`; no copiar largas composiciones de estilos por pantalla.
- La base visual de las cards es `Panel`, tomada del saldo de Inicio: `hero` para protagonismo, `content` con luz suave y `list` discreta para repeticiones. Conservar la card principal; estudiar la jerarquía antes de añadir otra y evitar convertir cada sección en una card.
- En administración que combina consulta con altas/edición, mostrar primero lo guardado y reutilizar `FormDisclosure` para plegar el formulario. Crear/editar abre el editor; guardar/cancelar lo recoge. Los formularios de creación directa permanecen visibles al entrar.
- Respetar Jardín de luz con tema Luz con raíces; mantener claridad, calma, movimiento sutil y preferencia de movimiento reducido.

## Texto y datos

- Nunca versionar capturas de validación ni forzar su inclusión con `git add -f`. Mantenerlas ignoradas en `docs/validacion/`, `test-results/` y `playwright-report/`. No generar capturas de pruebas exitosas de forma automática; guardarlas solo para diagnosticar fallos o revisar un detalle visual necesario, siempre localmente. Los iconos y recursos propios de la app no son capturas de validación.

- UTF-8 legible en UI y documentos; revisar explícitamente mojibake antes de cerrar cambios visibles.
- El nombre de la app es **Remindme**, centralizado en `src/config/app.ts`. No usar «Finanzas personales» como nombre comercial.
- App real vacía por defecto: sin semillas ficticias. Fixtures solo en tests y arnés técnico aislado. No importar saldos ni modificar la hoja original sin autorización específica.
- Sin secretos en cliente o Git. Sin importaciones, migraciones, publicación o push fuera del alcance autorizado.

Después de cambiar código: resumir qué cambió, por qué, archivos afectados y comprobaciones ejecutadas/recomendadas. Mantener actualizados los avances del roadmap.
