# ControlLabs API REST

API de ControlLabs para administrar ambientes, equipos, usuarios, novedades y préstamos de laboratorio. Usa Express, TypeScript, PostgreSQL y Prisma.

## Ejecutar en local

1. Instala Node.js 24 y PostgreSQL. Desde la raíz del proyecto ejecuta `npm ci`.
2. Para una instalación nueva, copia `.env.example` a `.env`. Completa los valores de PostgreSQL, incluyendo `PGPASSWORD`. Genera un secreto con el siguiente comando y guárdalo en `JWT_SECRET` en tu `.env`.

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

3. **Base nueva.** Crea la base y carga el esquema con los datos de práctica. Ajusta el servidor, usuario y nombre de la base a los valores de tu instalación. Si PostgreSQL no está en el PATH de Windows, ejecuta los comandos desde su carpeta `bin` o usa sus rutas completas.

   ```powershell
   createdb -h 127.0.0.1 -U postgres controllabs
   psql -h 127.0.0.1 -U postgres -d controllabs -v ON_ERROR_STOP=1 -f bd.sql
   ```

   **Base existente de la sesión 5.** Desde la raíz del proyecto, aplica los parches a esa base usando la configuración de tu `.env`.

   ```powershell
   npx prisma db execute --schema prisma/schema.prisma --file prisma/patches/add_user_password_hash.sql
   npx prisma db execute --schema prisma/schema.prisma --file prisma/patches/complete_catalogs.sql
   npx prisma db execute --schema prisma/schema.prisma --file prisma/patches/add_google_identity.sql
   ```

4. Ejecuta `npm run db:generate` para generar Prisma Client. Asigna las contraseñas de prueba con PowerShell 7. Usa una contraseña distinta por cuenta. Los valores se leen desde la entrada estándar y PostgreSQL guarda el hash bcrypt.

   ```powershell
   Read-Host -MaskInput 'Contraseña del guarda' | npm.cmd run -s auth:set-password -- guarda.seguridad@sena.edu.co
   Read-Host -MaskInput 'Contraseña del instructor' | npm.cmd run -s auth:set-password -- instructor.ti@sena.edu.co
   Read-Host -MaskInput 'Contraseña del administrador' | npm.cmd run -s auth:set-password -- admin.sena@sena.edu.co
   ```

   Para arrancar ejecuta `npm run dev` y abre `http://127.0.0.1:5000/api/v1/health`. En modo compilado usa `npm run build` seguido de `npm start`.

## Rutas y permisos

Todas las rutas de la tabla tienen el prefijo `/api/v1`.

| Rutas | Permisos |
| --- | --- |
| `GET /health`, `POST /auth/login` | Públicas |
| `GET /auth/me` | Cualquier sesión activa |
| `GET /auth/google`, `GET /auth/google/callback` | Inicio y retorno de Google OAuth cuando está configurado |
| `GET /users`, `POST /users`, `GET /users/:id`, `PATCH /users/:id`, `DELETE /users/:id` | Administrador. Se puede filtrar por `?activo=true` o `?activo=false` |
| `GET /ambientes`, `GET /equipos` | Cualquier sesión activa. Equipos admite `?ambienteId=<UUID>` |
| `POST /ambientes`, `PATCH /ambientes/:id`, `POST /equipos`, `PATCH /equipos/:id` | Administrador |
| `GET /novedades`, `POST /novedades` | Cualquier sesión activa. El reporte admite `equipoId`, `ambienteId` o ambos si corresponden al mismo ambiente |
| `PATCH /novedades/:id` | Administrador |
| `GET /dashboard/resumen`, `GET /dashboard/summary`, `GET /dashboard/metrics` | Administrador e instructor |
| `POST /loans` | Guarda. El cuerpo contiene `roomId`, `instructorId` y `numeroPc` |
| `GET /loans`, `GET /loans/search`, `GET /loans/history`, `GET /loans/:id` | El guarda consulta los que creó, el instructor los que tiene asignados y el administrador toda la colección |
| `PUT /loans/:id/accept` | Instructor asignado. La primera aceptación devuelve `200` y una repetición devuelve `409` |

Los perfiles `administrador` y `docente` del taller se corresponden con los roles `ADMIN` e `INSTRUCTOR` del JWT. `estudiante` queda disponible para la gestión de perfiles. La sesión 6 habilita JWT para `ADMIN`, `GUARDA` e `INSTRUCTOR`. El inicio de sesión devuelve un token de 15 minutos.

Los usuarios, ambientes y equipos usan UUID. Los préstamos y las novedades usan identificadores BIGINT representados como texto en el JSON. Los filtros de préstamos admiten `roomId` o `room`, y `startDate` y `endDate` en formato `YYYY-MM-DD`. El rango incluye todo el día final en UTC.

## Demostración con Google

1. En [Google Auth Platform](https://console.cloud.google.com/auth/overview), entra con una cuenta de Google y crea un proyecto para ControlLabs. En **Branding** y **Audience** configura la aplicación. Para una demo con Gmail, selecciona **External** y agrega tu correo como usuario de prueba.
2. En **Clients** crea un cliente de tipo **Web application**. Registra exactamente `http://127.0.0.1:5000/api/v1/auth/google/callback` como URI de redirección autorizada.
3. Completa `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_REDIRECT_URI` en tu `.env`. Para Google Workspace configura `GOOGLE_WORKSPACE_DOMAIN` con el valor institucional que corresponda. Para la demo en tu equipo, escribe en `GOOGLE_TEST_EMAILS` las cuentas Gmail autorizadas, separadas por comas.
4. Para una base ya creada, aplica `prisma/patches/add_google_identity.sql` y ejecuta `npm run db:generate`. Reinicia la API y abre `http://127.0.0.1:5000/api/v1/auth/google` en el navegador. Después de autenticarte, la API devuelve su JWT en JSON. Prueba `GET /api/v1/auth/me` con ese token en el encabezado Bearer.

Una identidad nueva autorizada recibe el rol de instructor. Un usuario existente conserva el rol de su perfil activo. Para la demostración local, el correo debe estar incluido en Google Auth Platform y en `GOOGLE_TEST_EMAILS`. Los secretos se guardan en el `.env` local.

El flujo estándar de las actividades de Postman usa correo y contraseña. Se puede ejecutar sin configurar Google.

## Práctica en Postman

Importa la [colección](postman/ControlLabs.postman_collection.json) y el [entorno local](postman/ControlLabs.local.postman_environment.json). Selecciona el entorno y asigna `guardPassword` e `instructorPassword` con las contraseñas que creaste. Ejecuta la carpeta **Sesión 6 · Flujo principal**. Las peticiones guardan los tokens y los identificadores necesarios para el recorrido.

Para la segunda carpeta, completa `adminPassword` y las credenciales de otra cuenta activa con perfil `docente`. Puedes crearla con `POST /api/v1/users` usando el token de administrador y los campos `nombre`, `email`, `password` y `rol`.

Para la presentación, ejecuta primero el flujo principal y muestra las respuestas de creación (201), acceso denegado (403) y aceptación (200). En el historial de Git están las versiones de práctica con validación, repositorio en memoria y PostgreSQL.

## Bitácora por sesión

| Sesión | Trabajo y comprobación |
| --- | --- |
| 1 | Arranque en `server.ts`, configuración de Express en `src/app.ts` y ruta `GET /api/v1/health`. Se conservó la migración a TypeScript y se agregó `.env.example`. |
| 2 | Rutas modulares para los cinco módulos del taller. Se verificaron altas, consultas, cambios parciales, filtros, baja lógica y el resumen de indicadores. |
| 3 | En el commit `b924a0e`, el DTO aceptó el formato inicial y llegó al controlador de práctica con `501`. La omisión de `nombreGuardaEntrega` y una cantidad enviada como texto devolvieron `400`. La ruta inexistente devolvió `404`. Un error forzado devolvió `500` con un mensaje genérico. El logger registra las peticiones antes de validarlas. `12` es un entero JSON y `"12"` es texto, por eso el segundo falla la validación. |
| 4 | En el commit `d533a90`, el servicio usa un repositorio en memoria. Se comprobó que crear, buscar y consultar funcionan y que dos aceptaciones concurrentes devuelven `200` y `409`. |
| 5 | En el commit `82cc247`, el adaptador Prisma persiste en PostgreSQL. Se comprobó el identificador BIGINT, el filtro por ambiente y la actualización atómica del estado. |
| 6 | Se verificaron login, rechazo de credenciales incorrectas y cuentas inactivas, tokens válidos y vencidos, restricciones por rol y pertenencia, y aceptación por el instructor asignado. |

La colección de Postman pasó las 17 peticiones y las 25 comprobaciones de Newman contra una base PostgreSQL de prueba.

Ejecuta `npm test` para compilar y comprobar las regresiones de préstamos y el protocolo OAuth con una identidad simulada. Esta suite funciona sin conectarse a PostgreSQL ni a Google.
