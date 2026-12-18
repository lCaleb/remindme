# Migraciones PostgreSQL de Remindme

Solo base `remindme` en Neon, con TLS y certificado verificado. La aplicación usa DATABASE_URL con rol `remindme_runtime`; la herramienta de migración utiliza DATABASE_ADMIN_URL. Ambas variables son privadas y viven en .env.local, ignorado por Git.

Orden para un entorno nuevo autorizado:

```powershell
npm run db:check
npm run db:migrate
npm run db:provision-runtime
npm run test:db
```

El runner usa el driver pg ya elegido. Abre una transacción, adquiere un bloqueo asesor de migraciones y registra nombre/checksum SHA-256 en `remindme_admin.migrations`. Todos los archivos pendientes se confirman juntos; si falla alguno se revierte el bloque. Solo imprime éxito después del COMMIT. Los finales de línea se normalizan a LF para que el checksum no dependa de Windows/Linux.

Los archivos aplicados son inmutables: editar o quitar uno causa rechazo. Las ampliaciones/correcciones se hacen en una migración posterior. La ejecución repetida valida checksums sin repetir DDL. El rol de ejecución no puede leer/modificar esa tabla ni crear tablas; puede borrar programación y reservas reemplazables de 003, además de suscripciones y eventos de avisos de 008, nunca cuentas, operaciones, aplicaciones o auditoría; las políticas RLS se incluyen en las migraciones.

El primer runner crea el rol limitado como NOLOGIN. `db:provision-runtime` habilita su acceso con una contraseña aleatoria y guarda la conexión sin mostrarla. Si ya existe una conexión válida, la comprueba sin rotarla. Si existe un login pero falta su conexión, se detiene en vez de restablecer credenciales silenciosamente. No utilizar el usuario propietario como conexión de la app.

Recuperación: un fallo de migración revierte su transacción y se corrige antes de volver a ejecutar. Si una migración ya fue confirmada, se añade otra que preserve los datos. No existe un comando down que elimine tablas ni se revierte un entorno poblado borrando esquemas. Antes de una migración sobre datos reales se preparará un respaldo/branch y un procedimiento de recuperación acorde al cambio. Ante discrepancia de checksum, revisar la versión aplicada y recuperar el archivo original; no manipular la tabla de versiones para ocultarla.

Las pruebas `test:db` usan usuarios de contexto sintéticos exclusivamente dentro de transacciones que terminan con ROLLBACK, sin insertar usuarios en Neon Auth. Se comprueba después que el workspace de prueba no persiste. Son verificaciones técnicas de SQL, no QA de usuario ni una sesión Google real.

Esquema inicial y alcance: [contrato de servidor](../docs/modelo/CONTRATO-SERVIDOR.md). La migración 003 incorpora compromisos/cuotas/condiciones, operaciones/aplicaciones, reservas y estado de trabajo. Las pantallas autenticadas usan /api/finance. Resumen y límites en SQL-2.md. No se incluyen semillas financieras.
