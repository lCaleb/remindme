# Evidencia de validación

Los reportes Markdown se versionan. Las capturas PNG, JPG, JPEG y WebP son evidencia local y están excluidas de Git mediante reglas de `docs/validacion/`; también se ignoran `test-results/` y `playwright-report/`. Es una regla permanente de `AGENTS.md`, no una exclusión puntual del stage. No usar `git add -f` para saltarla.

Las pruebas exitosas no guardan capturas automáticamente. Playwright captura solo ante fallo, en `test-results/`, y una revisión visual puntual puede guardar una imagen local si se necesita. No archivar nuevas capturas rutinariamente en la documentación. Los iconos y recursos legítimos de la aplicación siguen pudiendo versionarse.

Las imágenes enlazadas desde reportes históricos pueden existir en el disco del autor, pero no se incluyen en nuevos checkouts del repositorio. No se eliminan los archivos locales al retirarlos del índice de Git.

Doce capturas iniciales formaron parte del primer commit ya publicado. Su retirada del seguimiento actual no borra esos objetos del historial anterior. No se ha reescrito el historial. Esta corrección se incluye en el cierre de ajustes de fase 1 autorizado para commit y push.
