# Bitácora del proyecto

> Registro histórico: decisiones, entorno y verificaciones de cada fase, con las cifras y rutas de cada momento. Hasta `v0.6.0` era el README. Para conocer o probar el proyecto, empieza por el [README](../README.md).

Proyecto de gestión documental con autenticación JWT, control de acceso por roles, carpetas, carga de archivos y trazabilidad de auditoría.

La fuente de verdad técnica está en [`docs/AGENT_CONTEXT.md`](AGENT_CONTEXT.md) y el plan por fases en [`docs/PLAN_IMPLEMENTACION.md`](PLAN_IMPLEMENTACION.md).

## Estado actual

- ✅ **Preparación para el portafolio (`v0.7.0`, 28-12-2026)**: aplicación completa con Docker Compose (perfil `app`), datos ficticios con `scripts/demo-data.mjs`, README de presentación con capturas y esta bitácora aparte. Sin cambios en el código de la aplicación. Verificado desde un clon nuevo y en el navegador con los tres roles. Gates: backend **98 tests unitarios + 4 IT**, frontend **32 specs / 176 tests Vitest** y build OK.
- ✅ **Fase 5 — Estilo visual del frontend** cerrada y publicada en **`v0.6.0`** el 28-12-2026: tema cyan y naranja con Inter, chips de estado y estados vacíos compartidos, diseño adaptado a móvil, seis pantallas rediseñadas y modo oscuro según el sistema. Gates: backend **98 tests unitarios + 4 IT**, frontend **32 specs / 176 tests Vitest** y build OK. Recorrido en el navegador con ADMIN, UPLOADER y APPROVER. Detalle en `docs/phases/FASE-5-estilo-visual.md`.
- ✅ **`v0.5.1` (17-12-2026)**: el alta de carpetas permite elegir la ubicación, el árbol muestra la jerarquía real (los nombres cortos parecían subcarpetas) y los archivos subidos en local se conservan al recrear los contenedores (VersityGW sustituye a LocalStack). Gates: backend **98 tests unitarios + 4 IT**, frontend **28 specs / 143 tests Vitest** y build OK. Los PR #4 y #5 se fusionaron directamente en `main`; `develop` se igualó con `--ff-only` antes del release.
- ✅ **Fase 4 — Auditoría completa y cierre (HU-05)** cerrada y publicada en **`v0.5.0`** el 30-11-2026: backend **98 tests unitarios + 4 IT** en verde, frontend **28 specs / 139 tests Vitest** y build OK, y **29 comprobaciones E2E** contra la API real. DoD y riesgos revisados; integrada en `develop` y `main` con tag anotado `v0.5.0`.
- **Fase 2 — Carpetas, carga y auditoría base**, HU-06 completada y verificada; fase cerrada en `release/v0.3.0` con tag **`v0.3.0`**.
- ✅ **Fase 3 (HU-03 + HU-04)** implementada y verificada: backend con API/BD reales (**59 tests Java** y **51 comprobaciones E2E**) y frontend del flujo de revisión (**24 specs / 106 tests Vitest**, build OK y **43 comprobaciones** contra la API real; apartado 7 completado). DoD y riesgos cerrados el 27-11 con 19 comprobaciones E2E adicionales y carrera de aprobaciones resuelta (200 + 409 `DOCUMENT_CONFLICT`). Cerrada en `release/v0.4.0` con tag **`v0.4.0`**, integrada en `develop` y `main` y pusheada.
- ✅ **Fase 1 — Usuarios, autenticación y RBAC** completada y verificada (**19 tests Java** y **48 tests Vitest** en verde).
- ✅ **5.1 Backend** completado y verificado: entidad/roles, repositorio, JWT, filtro con recarga de BD, servicios, endpoints y `ProblemDetail`; 19 tests Java en verde y verificación E2E por API.
- ✅ **6.1 Frontend** completado y verificado: login reactivo, redirección por rol, panel de usuarios con tabla/diálogo, validadores compartidos y menú por rol; 48 tests Vitest en verde.
- ✅ **HU-06 Backend** completado y verificado: migraciones V3-V6, árbol de carpetas con `path` materializado, alta con duplicado 409, carga múltiple v1 `DRAFT` con SHA-256, S3/LocalStack, URL presignada y auditoría `UPLOAD` en la misma transacción; **34 tests Java** en verde.
- ✅ **HU-06 Frontend** completado y verificado: explorador con breadcrumbs, alta de carpeta, carga múltiple con progreso y acciones Ver/Descargar; **19 specs / 73 tests Vitest** en verde.
- ✅ **E2E HU-06** completado contra PostgreSQL y LocalStack reales: duplicado, dos cargas, checksum, presigned URL, auditoría, `.exe` rechazado y trigger append-only.
- ✅ **4.1 Máquina virtual WSL2** completada y verificada: Ubuntu 22.04 en WSL 2, Docker Desktop 4.100.1 con contexto `desktop-linux`, integración WSL2 activa.
- ✅ **4.2 `docker-compose.yml`** completada y verificada: PostgreSQL 16 y LocalStack community 4.13.1 `healthy`, bucket `gestion-documental` creado con CORS.
- ✅ **4.3 Esqueleto backend** completado y verificado: Spring Boot 3.5.16 + Java 21, `./mvnw clean verify` OK y `/actuator/health` → `{"status":"UP"}`.
- ✅ **4.4 Esqueleto frontend** completado y verificado: Angular 22.2.1 + Material 22.3.0, `npm run build` y 21 tests Vitest OK.
- ✅ **4.5 Verificación de la fase** completada: contenedores `healthy`, bucket con CORS, backend `UP`, frontend compilado y rutas/guards verificados. **Fase 0 finalizada**; siguiente: Fase 1 (usuarios, autenticación y RBAC).

## Control de versiones

- Repo inicializado en `main` con remoto `origin`: `https://github.com/devMilo031/gestionDocumental.git`.
- Estado publicado (Fase 0 + Fase 1) etiquetado como **`v0.2.0`** en `main`. No existía historial previo, así que Fase 0 queda incluida en este snapshot inicial.
- GitFlow: `develop` se creó desde `v0.2.0` y es la rama de integración; el trabajo entra por PR con merge commit (`--no-ff`). HU-06 quedó integrada en `develop` (`30f3115`) y la Fase 2 se publica desde `release/v0.3.0` con tag **`v0.3.0`**.
- Convención: Conventional Commits y ramas `feature/HU-NN-slug`, `feature/FASE-N-slug`, `release/vX.Y.Z` y `docs/slug`. SemVer por fase: `v0.1.0` Fase 0, `v0.2.0` Fase 1, `v0.3.0` Fase 2, `v0.4.0` Fase 3, `v0.5.0` Fase 4 (aplicado), `v0.5.1` correcciones (aplicado), `v0.6.0` Fase 5 (aplicado), `v0.7.0` portafolio (aplicado). No se prevé una `v1.0.0`: es un proyecto de portafolio.
- `.gitattributes` + `core.autocrlf=false` local mantienen LF en el índice (CRLF solo para `*.cmd`/`*.bat`, LF para `*.sh`). `.env` y artefactos de build siguen ignorados.

## Cierre Fase 4: entorno reproducible y verificación

Esta sección concentra lo necesario para reconstruir el proyecto desde cero y consultar el estado final. El detalle histórico de cada fase se conserva más abajo.

**Cierre GitFlow:** la Fase 4 llegó a `main` mediante PR #2 (`e8c8fd0`, merge directo desde la feature). Para dejar el historial consistente sin reescribirlo se hizo merge de `origin/main` en `develop` (`--ff-only`), se creó `release/v0.5.0`, se mergeó en `main` y `develop` con `--no-ff` y se etiquetó `v0.5.0` en `main`. Los PR #1 y #2 directos a `main` quedan documentados como desviaciones históricas.

### Arquitectura

| Capa | Implementación |
|---|---|
| Backend REST | Java 21 + Spring Boot 3.5.16, paquetes `com.gestiondocumental.{config,security,exception,common,auth,users,folders,documents,reviews,audit}`, Controller → Service → Repository, DTOs `record`. |
| Seguridad | JWT HS256 stateless; el filtro recarga el usuario desde BD en cada petición; `@PreAuthorize` con `ROLE_ADMIN`/`ROLE_UPLOADER`/`ROLE_APPROVER`; CORS solo `http://localhost:4200`. |
| Datos | PostgreSQL 16 + Flyway V1-V9, `ddl-auto: validate`; tablas en `snake_case`/plural con `created_at`/`updated_at`; `document_audits` append-only con trigger. |
| Archivos | Binarios en S3 (`gestion-documental`; VersityGW en local, volumen `s3-data`), metadatos/SHA-256/versión en PostgreSQL; URLs presignadas de 15 min. |
| Auditoría | Eventos de dominio + `@TransactionalEventListener(BEFORE_COMMIT)`; roles y metadatos snapshot en cada fila; timeline por documento y consulta global paginada. |
| Frontend | Angular 22 standalone + Signals + Reactive Forms + Material; `core` (guards/interceptores/layout/servicios), `features` (auth, admin, folders, documents, approvals, audit), `shared`; rutas lazy y guards funcionales. |

### Entorno desde cero (Fase 0)

```powershell
wsl --install -d Ubuntu-22.04                 # reiniciar y crear usuario Linux
# Docker Desktop: backend WSL2 + integración con Ubuntu-22.04
Copy-Item .env.example .env                   # solo si aún no existe
docker compose up -d
docker compose ps                             # postgres y storage: Up (healthy)
```

El servicio `storage` (VersityGW **`v1.12.0`**) crea el bucket y aplica CORS al arrancar. Los archivos se guardan en el volumen `s3-data` y sobreviven a `docker compose down`. Para empezar de cero: `docker compose down -v` (borra **la base de datos y los archivos**) y `docker compose up -d`.

Si vienes de LocalStack, ejecuta una vez `docker compose up -d --remove-orphans` para liberar el puerto 4566. Los archivos que guardaba LocalStack no se migran.

### Variables de entorno

| Variable | Uso / valor por defecto de desarrollo |
|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT` | Conexión JDBC; valores por defecto `gestion_documental`, `gestion_user`, `gestion_pass`, `5432`. |
| `JWT_SECRET`, `JWT_EXPIRATION_MINUTES` | Firma HS256 y caducidad (60 min). **Sobreescribir `JWT_SECRET` fuera de desarrollo local.** |
| `MAX_FAILED_ATTEMPTS`, `LOCK_MINUTES` | Política de bloqueo por login fallido (5 intentos / 15 min). |
| `FILE_MAX_SIZE_MB` | Límite multipart del backend (20 MB). |
| `SEED_ADMIN_FULL_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD_HASH` | Datos del ADMIN inicial; solo se aplican **antes del primer arranque**, porque Flyway no reejecuta V2. El hash es BCrypt, nunca texto plano. |
| `STORAGE_S3_ENDPOINT`, `STORAGE_S3_PUBLIC_ENDPOINT`, `STORAGE_S3_REGION`, `STORAGE_S3_BUCKET`, `STORAGE_S3_ACCESS_KEY`, `STORAGE_S3_SECRET_KEY` | Overrides opcionales de `storage.s3.*` (relaxed binding). Los valores fijados apuntan al S3 local en `http://localhost:4566`; `S3Client` usa `endpoint` y `S3Presigner`, `public-endpoint`. |

Las credenciales de PostgreSQL/S3 local y el ADMIN seed son **solo de desarrollo local**; en cualquier despliegue real deben reemplazarse. No hay endpoints de escritura sobre `document_audits`.

### Credenciales del ADMIN seed (solo desarrollo)

| Campo | Valor |
|---|---|
| Correo | `admin@gestiondocumental.local` |
| Contraseña | `Admin12345!` |
| Nombre | `Administrador` |
| Rol | `ROLE_ADMIN` (activo) |

### Matriz de roles

| Rol | Puede | No puede | Pantallas principales |
|---|---|---|---|
| `ROLE_ADMIN` | Todo lo de UPLOADER y APPROVER, administrar usuarios, auditoría global, borrar documentos propios o ajenos en estados editables. | Modificar auditoría (ni con SQL directo: trigger). | `/admin/users`, `/folders`, `/documents/:id`, `/audit`, `/audit/:id` |
| `ROLE_UPLOADER` | Crear carpetas, cargar/versionar/descargar/comentar, enviar a revisión, ver timelines, borrar sus documentos en `DRAFT`/`CHANGES_REQUESTED`. | Aprobar, administrar usuarios, consultar `/api/audit`. | `/folders`, `/documents/:id` |
| `ROLE_APPROVER` | Ver su bandeja, descargar/comentar, aprobar o devolver documentos asignados. | Crear carpetas, subir archivos, administrar usuarios, consultar `/api/audit`. | `/approvals` |

"Revisión y Aprobación" es solo la etiqueta de negocio visible en el menú; **no existe `ROLE_REVIEWER`** en BD ni en código.

### Arranque y comandos de prueba

```powershell
cd backend
.\mvnw.cmd clean verify          # 98 tests unitarios + 4 IT (requiere Docker para Testcontainers)
.\mvnw.cmd spring-boot:run       # http://localhost:8080

cd ..\frontend
npm install
npm run build
npm test -- --watch=false        # 28 specs / 139 tests
npm start -- --port 4200         # http://localhost:4200 (proxy /api → http://localhost:8080)
```

`frontend/proxy.conf.json` redirige `/api` al backend local, configurado en `angular.json` para el dev server; sin él el navegador recibe un 404 de Angular en `/api/auth/login`.

E2E de Fase 4 (con PostgreSQL, S3 local y backend arrancados): `node scripts/e2e-fase4.mjs` → **29 comprobaciones** del flujo ADMIN → UPLOADER → APPROVER → ADMIN. Los datos de verificación permanecen en la BD local porque `document_audits` es append-only. No hay navegador automatizado: la UI se cubre con Vitest + TestBed y el backend con API/BD reales.

### Mapa HU → endpoint → pantalla

| HU | Endpoints principales | Pantalla / componente |
|---|---|---|
| HU-01 Autenticación | `POST /api/auth/login`, `GET /api/auth/me` | `/login` (`LoginComponent`); redirección por rol. |
| HU-02 RBAC | `403` desde `@PreAuthorize`, recarga del rol en el filtro JWT | Guards funcionales, menú filtrado por rol y `/forbidden`. |
| HU-07 Usuarios | `GET /api/users`, `GET /api/users/reviewers`, `POST /api/users`, `PATCH /api/users/{id}` | `/admin/users` (`UserListComponent`, `UserFormDialog`). |
| HU-06 Carpetas y carga | `GET /api/folders/tree`, `GET /api/folders/{id}/breadcrumbs`, `POST /api/folders`, `GET /api/folders/{id}/documents`, `POST /api/documents`, `GET /api/documents/{id}/versions`, `GET /api/documents/{id}/download` | `/folders` (`FolderExplorerComponent`, `FolderUploadComponent`), `/documents/:id`. |
| HU-03 Envío a revisión | `POST /api/documents/{id}/send-to-review` | Diálogo "Enviar a revisión" en `/documents/:id`. |
| HU-04 Aprobación/devolución | `GET /api/documents/review-queue`, `POST /api/documents/{id}/approve`, `POST /api/documents/{id}/return`, `POST\|GET /api/documents/{id}/comments` | `/approvals` (`ReviewQueueComponent`, `ReviewDecisionComponent`). |
| HU-05 Auditoría y cierre | `DELETE /api/documents/{id}`, `GET /api/documents/{id}/audit`, `GET /api/audit?userId=&actionType=&from=&to=&page=&size=` | Pestaña "Historial" en `/documents/:id`, `/audit` (solo ADMIN) y `/audit/:id` (incluso eliminados). |

### Checklist `AGENT_CONTEXT.md`

| Regla | Resultado verificado |
|---|---|
| `snake_case`/plural y columnas de auditoría en todas las tablas | V1-V9: `users`, `folders`, `documents`, `document_versions`, `document_comments`, `document_audits` con `created_at`/`updated_at`. |
| DTOs `record`, sin entidades JPA ni `password_hash` en respuestas | Todos los request/response son `record`; `UserResponse`/`UserSummary` excluyen el hash. |
| RFC 7807 (`ProblemDetail` + `code`/`errors`) | `GlobalExceptionHandler`, entry point y access denied handler. |
| Roles exactos y `@PreAuthorize` | Solo `ROLE_ADMIN`, `ROLE_UPLOADER`, `ROLE_APPROVER`; sin `ROLE_REVIEWER` en código; `hasRole('ADMIN')` (sin prefijo `ROLE_` duplicado). |
| Auditoría por eventos | `ApplicationEventPublisher` + `@TransactionalEventListener(BEFORE_COMMIT)`, tabla append-only. |
| Standalone, Signals, Reactive Forms, guards/interceptores funcionales, features | Verificado en `app.config.ts`, `app.routes.ts`, `core/` y `features/`; `provideAnimationsAsync()` conservado por requisito de la tarea 4.4. |

### Definition of Done y riesgos (FASE 4 §§8-9)

- **Acciones auditadas:** `UPLOAD`, `NEW_VERSION`, `COMMENT`, `SENT_TO_REVIEW`, `APPROVED`, `REJECTED` y `DELETED` se registran en la misma transacción; `REJECTED` es acción, `CHANGES_REQUESTED` es estado.
- **Consultas:** timeline y auditoría global devuelven usuario, rol snapshot, fecha UTC, acción, versión y detalle (`comment_text`/`original_filename` con alias de compatibilidad), orden DESC; la paginación global conserva los filtros al cambiar de página.
- **Soft delete:** no aparece en listados ni en la bandeja, pero `/api/documents/{id}/audit` y `/api/audit` siguen mostrando el título y el historial; integridad referencial conservada.
- **Inalterabilidad:** sin endpoints de escritura sobre auditoría; trigger `BEFORE UPDATE OR DELETE` + `@Immutable` + tests de rollback y trigger.
- **Rendimiento:** índices en `occurred_at`, `user_id`, `action_type` (V9) y `(document_id, occurred_at DESC)` (V6); `size` acotado a 1-100.
- **Limpieza:** sin TODO/FIXME ni logs de debug en código de aplicación; los `console.log` de `scripts/e2e-fase4.mjs` son salida intencional del script; credenciales inseguras quedan reducidas a valores de desarrollo documentados y sobreescribibles.

---

## 4.1 Máquina virtual WSL2

### Decisiones cerradas de esta tarea

| Concepto | Valor elegido |
|---|---|
| Distribución Linux | Ubuntu 22.04 (`Ubuntu-22.04`) |
| Motor de contenedores | **Docker Desktop con backend WSL2** |
| Acceso a puertos desde Windows | `localhost` (sin IP fija ni entradas en `hosts`) |
| `storage.s3.endpoint` (Fase 0, tarea 4.3) | `http://localhost:4566` |
| `storage.s3.public-endpoint` (Fase 0, tarea 4.3) | `http://localhost:4566` |

Se elige Docker Desktop en lugar de Docker Engine puro dentro de WSL2 porque los puertos publicados por los contenedores son accesibles directamente desde Windows en `localhost`. Esto evita tener que consultar la IP de WSL2 con `hostname -I` y mantener sincronizadas las entradas `localstack.local` en:

- `/etc/hosts` de WSL2
- `C:\Windows\System32\drivers\etc\hosts` de Windows

Además, las URL presignadas que genere el backend necesitan un `public-endpoint` alcanzable desde el navegador; con Docker Desktop ese valor es estable (`http://localhost:4566`).

> Si más adelante se decidiera usar Docker Engine puro en WSL2, hay que actualizar ambos `hosts` y las dos propiedades `storage.s3.*` con la nueva IP/nombre, y documentar el cambio aquí.

### 1. Requisitos previos

- Windows 10 (build 19041+) o Windows 11, con virtualización por hardware activada en BIOS/UEFI (VT-x en Intel, AMD-V en AMD).
- Para comprobarlo: **Administrador de tareas → Rendimiento → CPU → Virtualización = Habilitada**. Si figura *Deshabilitada*, activarla en la BIOS/UEFI y reiniciar.
- Conexión a Internet para descargar la distro, Docker Desktop y las imágenes.

### 2. Instalar WSL2 y Ubuntu 22.04

Ejecutar **PowerShell como Administrador**:

```powershell
wsl --install -d Ubuntu-22.04
```

El comando habilita las características *Windows Subsystem for Linux* y *Virtual Machine Platform*, descarga Ubuntu 22.04 y pide reiniciar.

Tras el reinicio:

1. Se abre automáticamente la consola de Ubuntu y termina la instalación.
2. Crear el **usuario Linux** y su contraseña cuando lo solicite (no dejar solo al usuario `root`).
3. Cerrar esa consola.

Si `wsl --install` no está disponible (Windows 10 antiguo), habilitar manualmente como Administrador y reiniciar:

```powershell
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
```

Y después instalar la distro:

```powershell
wsl --install -d Ubuntu-22.04
```

### 3. Instalar Docker Desktop con backend WSL2

1. Descargar **Docker Desktop for Windows** desde <https://www.docker.com/products/docker-desktop/>.
2. Instalarlo con la opción **Use WSL 2 instead of Hyper-V** activada (viene por defecto).
3. Abrir Docker Desktop → **Settings → Resources → WSL Integration** y activar la integración con la distro `Ubuntu-22.04`.
4. Aplicar los cambios y esperar a que Docker Desktop indique que está *Running*.

### 4. Verificación de la tarea 4.1

Desde PowerShell de Windows:

```powershell
wsl --status
wsl --list --verbose
docker version
docker ps
```

Resultado esperado:

- `wsl --status` indica Ubuntu 22.04 como distro predeterminada y WSL versión 2.
- `wsl --list --verbose` muestra `Ubuntu-22.04` con `VERSION` = `2` y `STATE` = `Running`.
- `docker version` y `docker ps` responden sin error de conexión.
- `docker context ls` muestra `desktop-linux` como contexto activo.

Si la distro apareciera con `VERSION` = `1`, convertirla:

```powershell
wsl --set-version Ubuntu-22.04 2
```

Comprobación adicional desde dentro de la distro:

```bash
wsl -d Ubuntu-22.04 -- docker ps
```

Con Docker Desktop **no** es necesario ejecutar `hostname -I`, crear `localstack.local` ni editar ningún archivo `hosts`.

---

## 4.2 docker-compose.yml (raíz del proyecto)

> **Actualización (2026-12-16):** VersityGW sustituye a LocalStack como S3 local, porque LocalStack community perdía los archivos al recrear el contenedor mientras PostgreSQL conservaba sus registros. Se mantienen el puerto `4566` y las credenciales `test`/`test`. Las verificaciones anteriores a esta fecha se ejecutaron con LocalStack. Comprobado: un archivo subido por la API se descarga con el mismo SHA-256 tras eliminar y recrear el contenedor.

### Archivos creados

| Archivo | Contenido |
|---|---|
| `docker-compose.yml` | PostgreSQL 16 + VersityGW (S3), red `gestion-documental-net`, volúmenes `pgdata` y `s3-data`, healthchecks. |
| `.env.example` | Plantilla de variables (versionable). |
| `.env` | Copia local con credenciales de desarrollo (ignorada por Git). |
| `.gitignore` | Excluye `.env`, `target/`, `node_modules/`, `dist/`, etc. |

### Credenciales de ejemplo (solo desarrollo local)

| Variable | Valor |
|---|---|
| `POSTGRES_DB` | `gestion_documental` |
| `POSTGRES_USER` | `gestion_user` |
| `POSTGRES_PASSWORD` | `gestion_pass` |
| `AWS_REGION` | `us-east-1` |
| `S3_BUCKET` | `gestion-documental` |
| Access key / secret key del S3 local | `test` / `test` |

> **Histórico (LocalStack):** se fijó `localstack/localstack:4.13.1` (community) en lugar de `latest`. Desde 2026, `latest` (2026.x) exige `LOCALSTACK_AUTH_TOKEN` y el contenedor termina con exit code 55 si no hay licencia. Fijar la versión también hace reproducible el entorno. El healthcheck consulta `/_localstack/health` y acepta tanto `"s3": "available"` como `"s3": "running"` (el estado cambia tras la primera petición).

### Arranque

```powershell
Copy-Item .env.example .env   # solo si aún no existe
docker compose up -d
docker compose ps
```

Resultado esperado: ambos servicios `Up (healthy)`; PostgreSQL expuesto en `localhost:5432` y el S3 local en `localhost:4566`.

### Bucket y CORS

El servicio `storage` crea el bucket `S3_BUCKET` al arrancar y permite el origen `http://localhost:4200`; no hace falta `awslocal`. Para ver los archivos guardados:

```powershell
docker compose exec storage find /data/gestion-documental -type f
```

### Verificación realizada (Fase 0, con LocalStack)

- `docker compose ps` → `postgres` y `localstack` en estado `healthy`.
- `curl.exe http://localhost:4566/_localstack/health` → `"edition": "community"`, `"s3": "running"`, `"version": "4.13.1"`.
- `awslocal s3 ls` → `gestion-documental`.
- `awslocal s3api get-bucket-cors` → regla con `GET`, `HEAD` y origen `http://localhost:4200`.

Para reconstruir el entorno desde cero: `docker compose down -v` (borra los volúmenes: base de datos y archivos) y repetir el arranque.

---

## 4.3 Backend base

### Stack y archivos

| Concepto | Valor |
|---|---|
| Build | Maven Wrapper 3.3.4 (Maven 3.10.1), sin Maven instalado en Windows |
| Spring Boot | **3.5.16** (última 3.5.x, porque el plan exige 3.x) |
| Java | 21 |
| AWS SDK v2 | 2.59.9 (BOM importado explícitamente) |
| JJWT | 0.12.6 |

Estructura generada en `backend/`:

- `config/S3Properties.java` — `record` con `@ConfigurationProperties(prefix = "storage.s3")`.
- `config/S3Config.java` — bean `S3Client` con `endpointOverride`, `region`, credenciales estáticas y `pathStyleAccessEnabled(true)`.
- `security/SecurityConfig.java` — `STATELESS`, CSRF off, CORS `http://localhost:4200`, `/api/auth/**` y `/actuator/health` públicos, resto autenticado, `BCryptPasswordEncoder`, `AuthenticationManager` y `@EnableMethodSecurity`. El filtro JWT llega en la Fase 1.
- `exception/GlobalExceptionHandler.java` — `ProblemDetail` (RFC 7807) para 400/403/404/409/413/500 con extensión `code` (y `errors` en validación).
- `common/` con `package-info.java` y los paquetes vacíos `auth`, `users`, `folders`, `documents`, `reviews`, `audit` (con `.gitkeep`).
- `application.yml` — datasource desde variables de entorno, Flyway habilitado, JWT, storage S3 (`http://localhost:4566` para ambos endpoints) y `file.*`.
- `application-test.yml` — Testcontainers JDBC (`jdbc:tc:postgresql:16:///...`) y credenciales S3 dummy.

> **Desviaciones documentadas:** Spring Initializr ya solo genera Boot 4.x, así que se tomó el wrapper de un proyecto temporal y se escribió el `pom.xml` a mano con Boot 3.5.16. Boot 3.5 no gestiona AWS SDK v2, de ahí el BOM explícito; también se añadió `flyway-database-postgresql` (Flyway 11 lo requiere) y `spring-boot-starter-actuator` para `/actuator/health`.

### Arrancar y verificar

```powershell
cd backend
.\mvnw.cmd clean verify
.\mvnw.cmd spring-boot:run
curl.exe http://localhost:8080/actuator/health
```

Resultado verificado:

- `BUILD SUCCESS` compilando 6 fuentes Java.
- Arranca contra PostgreSQL 16.16; Flyway crea `flyway_schema_history` sin migraciones de negocio todavía.
- `GET /actuator/health` → `{"status":"UP"}`.
- Una ruta desconocida devuelve 404 con `ProblemDetail` (`RESOURCE_NOT_FOUND`).
- `/api/prueba` sin token devuelve 403 (el filtro JWT se añadirá en la Fase 1).

---

## 4.4 Frontend base

### Stack y archivos

| Concepto | Valor |
|---|---|
| CLI / Angular | Angular CLI 22.2.1 (Angular 22.2.x; cumple "17+") |
| Node / npm | Node 24.19.0 / npm 11.17.0 |
| UI | Angular Material 22.3.0, tema `azure-blue` + Roboto, Material Symbols Outlined |
| Tests | Vitest 5 (runner por defecto del CLI) |

Estructura creada en `frontend/src/app/`:

- `core/models/` — `role.model.ts`, `user.model.ts`, `problem-detail.model.ts` y `auth.model.ts` (contratos de `/api/auth/login`).
- `core/services/token.service.ts` — JWT y usuario en `sessionStorage`, expuestos como `signal`; es el único punto que toca el storage.
- `core/services/auth.service.ts` — `isAuthenticated()` y `currentUser()` signals, `login()`, `setSession()`, `clearSession()`, `logout()`, `hasRole()` y `hasAnyRole()`.
- `core/services/notification.service.ts` — `MatSnackBar` global para los errores publicados por el interceptor.
- `core/interceptors/auth.interceptor.ts` — añade `Authorization: Bearer <token>` salvo en `/api/auth/login`.
- `core/interceptors/error.interceptor.ts` — 401 limpia sesión y navega a `/login?returnUrl=...`; 403 muestra mensaje; el resto publica `ProblemDetail.detail`. Nunca redirige si la petición ya era de login.
- `core/guards/auth.guard.ts` y `core/guards/role.guard.ts` — `CanActivateFn` con redirección a `/login` o `/forbidden`.
- `core/layout/main-layout.component.ts` — toolbar + sidenav; el menú se filtra por el rol del usuario (`hasAnyRole` implícito) e incluye `<router-outlet>`.
- `features/{auth,admin,folders,documents,approvals,audit}/*.routes.ts` — carga lazy con componentes placeholder hasta su fase real (documentado en cada archivo y en `app.routes.ts`).
- `shared/forbidden/` y `shared/placeholder/` — pantalla de acceso denegado y placeholders de features.

### Arrancar y verificar

```powershell
cd frontend
npm install
npm run build
npm test -- --watch=false
npm start   # http://localhost:4200
```

Resultado verificado:

- `npm run build` genera el bundle con chunks lazy para las seis features.
- `npm test -- --watch=false` → 6 archivos, 21 tests OK (sesión, interceptores, guards y rutas).
- `/login` y `/forbidden` son rutas públicas; el resto está tras `authGuard` y, según la ruta, `roleGuard`.

> **Desviaciones documentadas:** el CLI instalado es 22.x (no 17.x), compatible con Node 24 y con el requisito "Angular 17+". Se usó `--file-name-style-guide=2016` para mantener los nombres `*.component.ts` del plan. `provideAnimationsAsync()` sigue disponible en v22 pero está deprecado desde 20.2; se conserva porque la tarea 4.4 lo exige y se añadió `@angular/animations`. El menú de "Revisión y Aprobación" corresponde al rol `ROLE_APPROVER`, sin crear un rol `REVIEWER`.

---

## 4.5 Verificación de la fase

Comandos ejecutados y resultados:

| Comando | Resultado |
|---|---|
| `docker compose ps` | `postgres` y `localstack` en `Up (healthy)`; puertos `5432` y `4566` publicados. |
| `awslocal s3 ls` | `gestion-documental` visible. En esta sesión hubo que llamar a `%APPDATA%\Python\Python314\Scripts\awslocal.bat` porque `awslocal` no estaba en el PATH. |
| `awslocal s3api get-bucket-cors --bucket gestion-documental` | `GET`/`HEAD`, origen `http://localhost:4200`, `MaxAgeSeconds=3000`. |
| `.\backend\mvnw.cmd clean verify` | `BUILD SUCCESS` (6 fuentes Java, sin tests de negocio aún). |
| `.\backend\mvnw.cmd spring-boot:run` | Arranca con PostgreSQL 16.16; Flyway valida 0 migraciones de negocio; `GET http://localhost:8080/actuator/health` → `{"status":"UP"}`. |
| `npm run build` | Compila con chunks lazy de las seis features. |
| `npm start -- --port 4200` | Servidor en `http://localhost:4200`; `/forbidden` y `/folders` devuelven 200 (SPA fallback). |
| `npm test -- --watch=false` | 6 archivos, 21 tests OK, incluido `app.routes.spec.ts` con las rutas reales. |

La redirección client-side se validó con `RouterTestingHarness` sobre `app.routes.ts`: sin sesión, `/folders` → `/login?returnUrl=%2Ffolders`; con `ROLE_APPROVER`, `/admin/users` → `/forbidden`; y `/forbidden` renderiza "Acceso denegado". No se usó navegador automatizado porque el entorno no lo tiene. Los servidores temporales (8080 y 4200) se detuvieron al terminar.

**Estado:** Fase 0 completada. Siguiente paso: **Fase 1 — Usuarios, autenticación y RBAC** ([`docs/phases/FASE-1-usuarios-autenticacion-rbac.md`](phases/FASE-1-usuarios-autenticacion-rbac.md)).

---

# FASE 1 — Usuarios, autenticación y RBAC

## 4. Modelo de datos (Flyway)

### Prerrequisitos validados (numeral 3 de la fase)

| Comprobación | Resultado |
|---|---|
| Docker Desktop / daemon | Estaba detenido; se arrancó (`Docker Engine 29.9.3`). |
| `docker compose ps` | `postgres` y `localstack:4.13.1` en `Up (healthy)`, puertos `5432` y `4566`. |
| PostgreSQL | `pg_isready` OK y `PostgreSQL 16.16`. |
| LocalStack | El bucket `gestion-documental` no existía tras el reinicio; se recreó con `awslocal s3 mb` y se aplicó `cors.json` (GET/HEAD desde `http://localhost:4200`). |
| Seguridad base / `ProblemDetail` | `GET /actuator/health` → `{"status":"UP"}`. El `GlobalExceptionHandler` existe y produce RFC 7807, pero las respuestas 401/403 del filtro de seguridad aún son vacías: se corregirá en el numeral 5 con `AuthenticationEntryPoint` y `AccessDeniedHandler` (ya previsto en el plan). |

### Archivos creados

| Archivo | Contenido |
|---|---|
| `backend/src/main/resources/db/migration/V1__create_users.sql` | Tabla `users` con `id` identity, `full_name`, `email`, `password_hash`, `role` con CHECK de los tres roles exactos, `active`, `failed_login_attempts`, `locked_until`, `created_at`/`updated_at` y `CREATE UNIQUE INDEX uq_users_email ON users (lower(email))`. |
| `backend/src/main/resources/db/migration/V2__seed_admin.sql` | `INSERT ... SELECT ... WHERE NOT EXISTS` sobre `lower(email)`, por lo que es idempotente también con distinta capitalización. |
| `backend/src/main/resources/application.yml` | `spring.flyway.placeholders` con valores por defecto de desarrollo y overrides por entorno. |

### Credenciales del ADMIN inicial (solo desarrollo)

| Campo | Valor |
|---|---|
| Correo | `admin@gestiondocumental.local` |
| Contraseña | `Admin12345!` |
| Nombre | `Administrador` |
| Rol | `ROLE_ADMIN`, `active = true` |

El `password_hash` se generó con `BCryptPasswordEncoder` (coste 10) desde el classpath del proyecto y se fijó en `application.yml`. No se ha implementado el cambio obligatorio de contraseña en primer login (requiere los endpoints del numeral 5); **cambiar estas credenciales fuera de desarrollo local**.

Para usar otros datos, definir **antes del primer arranque**:

```powershell
$env:SEED_ADMIN_EMAIL='otro@ejemplo.local'
$env:SEED_ADMIN_FULL_NAME='Otro administrador'
# Hash BCrypt calculado previamente, no texto plano:
$env:SEED_ADMIN_PASSWORD_HASH='$2a$10$...'
.\backend\mvnw.cmd spring-boot:run
```

Si la migración ya se aplicó, cambiar estos valores no reescribe el usuario (Flyway no vuelve a ejecutar V2). También se documentaron las variables en `.env.example` como opcionales.

### Verificación realizada

- `.\mvnw.cmd clean verify` → `BUILD SUCCESS`.
- Arranque del backend → Flyway: `Successfully applied 2 migrations ... now at version v2`; `GET /actuator/health` → `{"status":"UP"}`.
- `select version, description, success from flyway_schema_history` → `(1, create users, t)` y `(2, seed admin, t)`.
- `\d users` → columnas y tipos esperados, índice único `uq_users_email` sobre `lower(email)` y CHECK `users_role_check` con los tres roles.
- Consulta del seed → un usuario `ROLE_ADMIN`, activo, con 0 intentos fallidos y `locked_until` nulo; `BCryptPasswordEncoder.matches("Admin12345!", hash)` → `true`.
- Inserción de prueba con el correo en mayúsculas dentro de una transacción revertida → `INSERT 0 0` y recuento `1`: la idempotencia funciona.

---

## 5. Backend: usuarios, autenticación y RBAC

### Archivos creados

| Archivo | Contenido |
|---|---|
| `users/entity/User.java` y `Role.java` | Entidad JPA sobre `users` (auditoría, intentos y bloqueo) y enum con `label()` para la UI. |
| `users/repository/UserRepository.java` | `findByEmailIgnoreCase`, `existsByEmailIgnoreCase` y `findByRoleAndActiveTrue`. |
| `users/service/UserService.java` | Alta con BCrypt y 409 por correo duplicado, edición de rol/estado, listados y actualización de intentos fallidos en `REQUIRES_NEW` (se persiste aunque el login falle). |
| `users/controller/UserController.java` | `GET /api/users`, `GET /api/users/reviewers`, `POST /api/users` y `PATCH /api/users/{id}` con `@PreAuthorize`. |
| `auth/service/AuthService.java` y `auth/controller/AuthController.java` | `POST /api/auth/login` y `GET /api/auth/me`. |
| `security/JwtService.java`, `JwtProperties.java` | HS256 con `sub = id`, `role`, `iat` y `exp`; secreto y caducidad desde `security.jwt.*`. |
| `security/JwtAuthenticationFilter.java` | Valida el `Bearer`, recarga usuario desde BD en cada petición y construye la autoridad con su rol **actual**; omite `/api/auth/login`. |
| `security/CustomUserDetailsService.java`, `RestAuthenticationEntryPoint.java`, `RestAccessDeniedHandler.java`, `SecurityErrorResponse.java` | Carga por correo, 401/403 con `ProblemDetail` y mapeo de roles. |
| `config/LoginPolicyProperties.java` | Umbral `security.login.max-failed-attempts` (5) y `lock-minutes` (15), sobreescribibles por entorno. |
| `exception/*Exception.java` + `GlobalExceptionHandler.java` | Códigos `AUTH_INVALID_CREDENTIALS`, `AUTH_ACCOUNT_DISABLED`, `AUTH_ACCOUNT_LOCKED`, `USER_EMAIL_TAKEN`, `RESOURCE_NOT_FOUND` y 400 para JSON malformado. |

`SecurityConfig` registra el filtro antes de `UsernamePasswordAuthenticationFilter` y mantiene STATELESS, CSRF off y CORS solo para `http://localhost:4200`. Las respuestas nunca incluyen `password_hash`, intentos ni bloqueo.

### Tests y verificación realizada

- `.\mvnw.cmd clean verify` → `BUILD SUCCESS`, 33 fuentes principales y **19 tests** en verde: `JwtServiceTest`, `JwtAuthenticationFilterTest`, `AuthServiceTest` y `UserServiceTest` (JUnit 5 + Mockito, sin Docker).
- Arrancado contra PostgreSQL 16 con Flyway en v2; `GET /actuator/health` → `UP`.
- `POST /api/auth/login` con las credenciales del seed → 200 con JWT (`sub`, `role`, `iat`, `exp`) y `UserSummary` sin datos sensibles.
- `GET /api/auth/me`, `GET /api/users` y `GET /api/users/reviewers` con token de ADMIN → 200.
- Sin token y con token inválido en `/api/users` → 401 `AUTH_INVALID_CREDENTIALS` con `ProblemDetail`.
- Credenciales erróneas → 401 genérico; correo duplicado en distinta capitalización → 409 `USER_EMAIL_TAKEN`.
- UPLOADER en `/api/users` → 403 `ACCESS_DENIED`.
- Cambiar el rol de un usuario con PATCH cambia el resultado con un **token ya emitido**: de ADMIN a UPLOADER → 403 y de vuelta a ADMIN → 200 (efecto inmediato, sin esperar a que expire el JWT).
- Desactivar la cuenta → 403 `AUTH_ACCOUNT_DISABLED` tanto al loguear como con un token anterior.
- Cinco logins fallidos → el siguiente login correcto devuelve 403 `AUTH_ACCOUNT_LOCKED`.
- El usuario de prueba creado para estas comprobaciones se eliminó de la BD al terminar.

---

## 6. Frontend: login y panel de administración

### Archivos creados / completados

| Archivo | Contenido |
|---|---|
| `src/app/features/auth/login/login.component.ts|html|scss` | Formulario reactivo tipado, `Validators.required`/email, botón deshabilitado al enviar, errores 401 genérico y 403 con detalle, navegación por rol. |
| `src/app/features/admin/user.service.ts` | `list()`, `create()`, `updateRole()`, `setActive()` y `listReviewers()` contra los endpoints de HU-07. |
| `src/app/features/admin/user-list.component.ts` | `MatTableDataSource` con Nombre, Email, Rol, Estado y Fecha de creación; paginación, orden, "Nuevo usuario", "Editar" y toggle de activo. |
| `src/app/features/admin/user-form.dialog.ts` | Alta/edición en `MatDialog`; selección de rol con las tres etiquetas de negocio; alta oculta en edición; 409 visible en el diálogo. |
| `src/app/features/admin/admin.routes.ts` | `/admin/users` carga `UserListComponent` (el guard de rol ya estaba en `app.routes.ts`). |
| `src/app/shared/validators/form-validators.ts` | `emailPattern`, `minPasswordLength = 8`, mensajes y helper de errores compartidos con el backend. |
| `src/app/core/models/{user,role}.model.ts` | `UserSummary`, `UserResponse`, DTOs de alta/edición, `ROLE_HOME`, prefijos por rol y `canAccessPath()`. |
| `src/app/core/interceptors/error.interceptor.ts` | Los 403 de `/api/auth/login` ya no generan snackbar genérico: el componente muestra el detalle de cuenta deshabilitada/bloqueada. |
| `src/app/core/layout/main-layout.component.ts` | El menú usa `authService.hasAnyRole(...)`; UPLOADER y APPROVER no ven "Usuarios". |

### Decisiones de esta tarea

- `AuthService.login()` ya hacía `setSession(response)`; el componente solo decide la navegación. ADMIN → `/admin/users`, UPLOADER → `/folders`, APPROVER → `/approvals`.
- Se conserva el `returnUrl` del guard solo si es una ruta interna (`//evil.com` se rechaza) y compatible con el rol del usuario; si no, se usa la ruta por rol.
- `ROLE_APPROVER` sigue siendo el único rol de código; "Revisión y Aprobación" es solo la etiqueta visible.
- En edición el formulario no envía contraseña: solo llama a `PATCH /api/users/{id}` con `{ role }`. El toggle usa `{ active }`.

### Tests y verificación realizada

| Comando | Resultado |
|---|---|
| `npm run build` | Compila; chunks lazy para login y `user-list`. Aviso de budget inicial (617 kB vs 500 kB) por Material, sin error. |
| `npm test -- --watch=false` | 12 archivos, **48 tests** en verde (antes 21): +27 tests de login, servicios, diálogo, tabla, validadores, menú e interceptor. |
| Test de `LoginComponent` | Admin seed → `/admin/users`; UPLOADER → `/folders`; APPROVER → `/approvals`; `returnUrl` permitido/externo; 401 → "Credenciales inválidas"; 403 → "La cuenta está deshabilitada"; campos vacíos y correo inválido no envían. |
| Test de `UserFormDialog` | Alta con cuerpo esperado; contraseña de 5 caracteres bloqueada; 409 → "El correo ya se encuentra en uso" sin cerrar; edición sin validador de contraseña y solo `updateRole()`. |
| Test de `UserListComponent` / `UserService` | Carga, paginación/orden configurados, alta/edición con recarga, toggle y reversión en error; URLs y bodies PATCH/POST correctos. |
| Tests existentes | `app.routes.spec.ts` y `guards.spec.ts` confirman `/admin/users` → `/forbidden` para APPROVER; `JwtServiceTest`/E2E API del numeral 5 confirman el efecto inmediato del cambio de rol y el 403 de API para UPLOADER. |

No hay navegador automatizado en el entorno: las interacciones de UI se verificaron con TestBed/Vitest sobre los componentes reales y el router de la aplicación; el backend se verificó por API en el numeral 5.

**Estado:** Fase 1 completada. Siguiente paso: **Fase 2 — Carpetas, carga de archivos y auditoría** ([`docs/phases/FASE-2-carpetas-carga-auditoria.md`](phases/FASE-2-carpetas-carga-auditoria.md)).

---

# FASE 2 — Carpetas, carga de archivos y auditoría base

Cubre HU-06 completa y la base de HU-05. El detalle de tareas está en [`docs/phases/FASE-2-carpetas-carga-auditoria.md`](phases/FASE-2-carpetas-carga-auditoria.md); la rama de trabajo fue `feature/HU-06-arbol-carpetas`, integrada en `develop` con merge commit.

## Prerrequisitos validados

| Comprobación | Resultado |
|---|---|
| Gates de Fase 1 | `.\backend\mvnw.cmd clean verify` → 19 tests Java OK; `npm run build` y `npm test -- --watch=false` → 48 tests Vitest OK. |
| `docker compose ps` | `postgres` y `localstack:4.13.1` en `Up (healthy)`, puertos `5432` y `4566`. |
| Bucket S3 | `gestion-documental` recreado con `awslocal s3 mb` y CORS `GET`/`HEAD` desde `http://localhost:4200` (`cors.json`). |
| Backend | `GET /actuator/health` → `{"status":"UP"}` y `POST /api/auth/login` con el ADMIN seed → JWT válido. |
| Git | `develop` creada desde `v0.2.0`; `AGENTS.md` documentó la estrategia GitFlow antes de abrir la feature. |

## Backend

| Archivo / migración | Contenido |
|---|---|
| `V3__create_folders.sql` | `folders` con `parent_id`, `path` materializado y `UNIQUE (name, COALESCE(parent_id, 0))`. |
| `V4__create_documents.sql` | Enum `document_status`, `documents` con `current_version`, `status`, `assigned_reviewer_id` y `deleted_at`. |
| `V5__create_document_versions.sql` | `document_versions` separada de `documents`, con `storage_key`, checksum y `UNIQUE (document_id, version_number)`. |
| `V6__create_document_audits.sql` | `document_audits` append-only con trigger `BEFORE UPDATE OR DELETE` y check de `action_type`. |
| `folders/service/FolderService.java` | Alta con nombre recortado y no vacío, duplicado por nivel → 409, `path` recalculado tras `save`, árbol anidado y breadcrumbs desde `path`. |
| `documents/service/DocumentService.java` | Carga de `files[]` como documentos independientes v1 `DRAFT`, validación de extensión/tamaño, SHA-256, clave S3 con UUID, compensación S3 si la transacción no hace commit y publicación de `DocumentUploadedEvent`. |
| `documents/storage/*` y `config/S3Config.java` | `FileStorageService`, `S3StorageService` con `pathStyleAccessEnabled(true)` y `S3Presigner` separado con `public-endpoint`. |
| `audit/event/AuditEventListener.java` y `audit/service/AuditService.java` | Escritura con `@TransactionalEventListener(BEFORE_COMMIT)` y consulta `findByDocumentId` ordenada por `occurred_at DESC`. |
| `exception/GlobalExceptionHandler.java` | `FOLDER_DUPLICATE_NAME` 409, `FILE_INVALID_TYPE` 400, `FILE_TOO_LARGE` 413 y `RESOURCE_NOT_FOUND` 404 con `ProblemDetail`. |

Contratos añadidos: `GET /api/folders/tree`, `GET /api/folders/{id}/breadcrumbs`, `POST /api/folders`, `GET /api/folders/{id}/documents`, `POST /api/documents`, `GET /api/documents/{id}`, `GET /api/documents/{id}/versions`, `GET /api/documents/{id}/download?version=` y `GET /api/documents/{id}/audit`. La descarga responde **`200 {"url":"..."}`**, no 302: el cliente abre la URL presignada (15 minutos).

## Frontend

- `features/folders/folders.routes.ts` y `features/documents/documents.routes.ts` sustituyen los placeholders por las pantallas reales; `features/audit/audit.routes.ts` quedó completado en Fase 4 con `/audit` y `/audit/:id`.
- `FolderExplorerComponent`: signals para árbol, migas y documentos; selección de carpeta, alta solo para UPLOADER/ADMIN y listado con versión, chip de estado y acciones Ver/Descargar.
- `FolderFormDialog`: `required` + `maxLength(120)`, `parentId` implícito (raíz o carpeta actual) y mensaje visible para el 409 de duplicado.
- `FolderUploadComponent`: selección múltiple por input o drag&drop, validación local con los mismos límites del backend, progreso con `reportProgress` y recarga del listado.
- `DocumentService`: `upload`, `getById`, `versions`, `download` (abre `{url}`) y `audit`.

## Decisiones y correcciones de esta fase

- No se añadió el artefacto `s3-presigner`: la versión fijada del BOM de AWS SDK v2 (`2.59.9`) expone `S3Presigner` desde `s3`.
- `DocumentAudit` es `@Immutable`: sin esa anotación, `@PreUpdate` provocaba un `UPDATE` y el trigger append-only rechazaba la subida con BD real.
- `FolderService` calcula el `path` después del primer `save`; el valor inicial `null` violaba `NOT NULL` solo con PostgreSQL real y ya tiene test de regresión.
- La columna `deleted_at` existe, pero el borrado y los eventos `NEW_VERSION`, `COMMENT`, `SENT_TO_REVIEW`, aprobaciones y `REJECTED` se implementan en fases posteriores.

## Verificación

| Comando / comprobación | Resultado |
|---|---|
| `.\backend\mvnw.cmd clean verify` | `BUILD SUCCESS`, **34 tests Java** en verde (19 de Fase 1 + 15 nuevos). |
| `npm run build` | Compila con chunks lazy de folders, documents y audit. |
| `npm test -- --watch=false` | **19 specs / 73 tests Vitest** en verde (+7 specs / +25 tests). |
| E2E con PostgreSQL y LocalStack | `SMOKE HU-06 OK`: carpeta duplicada → 409; dos archivos → dos documentos v1 `DRAFT`, versiones con checksum y una fila `UPLOAD`; descarga con URL presignada válida; `.exe` → 400 sin objeto S3; `UPDATE` manual a `document_audits` rechazado por el trigger. |
| Rollback | Tests de regresión verifican que no queda auditoría ni objeto S3 si la transacción no hace commit. |
| Límites de archivo | 413 cubierto por tests de servicio y componente; el E2E comprobó el rechazo de extensión con `.exe`. |

**Estado histórico:** Fase 3 completada y cerrada en `v0.4.0`; la Fase 4 se cerró después en `v0.5.0` ([`docs/phases/FASE-4-auditoria-cierre.md`](phases/FASE-4-auditoria-cierre.md)).

---

# FASE 3 — Flujo de revisión y aprobación (backend 6.1 y 6.3)

Ramas de trabajo apiladas: `feature/HU-03-envio-revision` → `feature/HU-04-revision-aprobacion`. El detalle de tareas está en [`docs/phases/FASE-3-flujo-revision-aprobacion.md`](phases/FASE-3-flujo-revision-aprobacion.md).

## Backend implementado

| Archivo / migración | Contenido |
|---|---|
| `V7__create_document_comments.sql` | `document_comments` con `document_id`, `version_number`, `user_id` y `comment_text`; índice por documento/fecha. |
| `V8__add_documents_version.sql` | Columna `version` en `documents` para `@Version` (bloqueo optimista). |
| `documents/service/DocumentStateMachine.java` | Única fuente de verdad de `SEND_TO_REVIEW`/`APPROVE`/`RETURN`/`NEW_VERSION`/`DELETE`; bloqueo en `IN_REVIEW`/`APPROVED`; comentario obligatorio en devolución. |
| `documents/service/DocumentService.java` | Envío a revisión con revisor activo `ROLE_APPROVER`, nota en metadata, carga de v2 tras devolución y comentarios generales. |
| `reviews/service/ReviewService.java` | Bandeja solo de documentos asignados, aprobación y devolución con eventos `APPROVED`/`REJECTED`/`COMMENT`. |
| `exception/GlobalExceptionHandler.java` | `DOCUMENT_INVALID_STATE` 409, `DOCUMENT_LOCKED` 409, `COMMENT_REQUIRED` 400, `REVIEWER_NOT_AVAILABLE` 400, `REVIEWER_NOT_ASSIGNED` 403 y `DOCUMENT_CONFLICT` 409. |

Contratos nuevos: `POST /api/documents/{id}/send-to-review`, `GET /api/documents/review-queue`, `POST /api/documents/{id}/approve`, `POST /api/documents/{id}/return`, `POST /api/documents/{id}/versions`, `POST|GET /api/documents/{id}/comments`. `REJECTED` sigue siendo solo acción de auditoría; `CHANGES_REQUESTED` es el estado.

## Verificación 6.3 (26-11-2026)

| Comprobación | Resultado |
|---|---|
| `.\backend\mvnw.cmd clean verify` | `BUILD SUCCESS`, **59 tests Java** en verde. |
| Flyway con PostgreSQL real | De v6 a **v8**: V7 crea `document_comments` y V8 añade `documents.version`; `ddl-auto: validate` OK. |
| E2E con PostgreSQL 16.16 + LocalStack 4.13.1 | **51 comprobaciones HTTP en verde** con usuarios temporales (UPLOADER, dos APPROVER y uno inactivo), una carpeta y dos documentos. |
| Envío desde `DRAFT` | doc 18 → `IN_REVIEW`, revisor asignado 12, auditoría `SENT_TO_REVIEW` id 37 con `reviewerId` y `note`. |
| Transiciones inválidas | `APPROVED` → envío 409 `DOCUMENT_INVALID_STATE`; revisor inactivo y UPLOADER como revisor → 400 `REVIEWER_NOT_AVAILABLE`. |
| Aprobación | Revisor asignado → `APPROVED`; otro revisor → 403 `REVIEWER_NOT_ASSIGNED`; nueva versión sobre aprobado → 409 `DOCUMENT_LOCKED`. |
| Devolución | Sin comentario → 400 `COMMENT_REQUIRED`; con comentario → `CHANGES_REQUESTED`, `document_comments` id 6 en v1 y auditorías `REJECTED`/`COMMENT` ids 42/43. |
| Nueva versión | doc 19 → v2, `current_version = 2`, estado `DRAFT`, v1 conservada en `document_versions`, auditoría `NEW_VERSION` id 44 y objetos v1/v2 en S3 bajo `documents/21/19/`. |
| Flujo completo | v2 se envió de nuevo y se aprobó; 11 filas de auditoría en total para los docs 18/19 (ids 36-46), con `APPROVED` y `COMMENT` en v2. |

> Los datos de esta verificación permanecen en la BD local: `document_audits` es append-only (trigger V6) y no admite `DELETE`. La carrera real de dos aprobaciones concurrentes se simuló el 27-11-2026: una respuesta 200 y otra 409 `DOCUMENT_CONFLICT`, con una sola fila `APPROVED` en auditoría (doc 25); el 409 se apoya en `@Version` y su handler.

## Verificación 7.3 (26-11-2026)

| Comprobación | Resultado |
|---|---|
| `npm test -- --watch=false` | **24 specs / 106 tests Vitest** en verde. |
| `npm run build` | Compilación OK; solo la advertencia de presupuesto ya existente (644,43 kB > 500 kB). |
| `.\backend\mvnw.cmd clean verify` | `BUILD SUCCESS`, **59 tests Java** en verde. |
| E2E contra API real (PostgreSQL + LocalStack) | **43 comprobaciones HTTP en verde** (doc 20): carga → envío a revisión → bandeja → devolución con comentario → v2 → reenvío → aprobación. |
| Validaciones de la UI y de la API | Lista de revisores filtrada, comentario obligatorio solo al devolver (400 `COMMENT_REQUIRED`), otro APPROVER no asignado (403 `REVIEWER_NOT_ASSIGNED`). |
| Timeline final | `UPLOAD`, `SENT_TO_REVIEW`, `REJECTED`, `COMMENT`, `NEW_VERSION` y `APPROVED` presentes. |

> La cobertura es Vitest + API real, sin navegador E2E. Los datos de prueba permanecen en la BD local porque `document_audits` es append-only.

**Estado:** Fase 3 verificada y cerrada en `release/v0.4.0` (tag `v0.4.0`); mergeada en `develop` y `main` y pusheada. El detalle del cierre está en el apartado 10 de [`docs/phases/FASE-3-flujo-revision-aprobacion.md`](phases/FASE-3-flujo-revision-aprobacion.md).

---

# FASE 4 — Auditoría completa y cierre

Rama de trabajo original: `feature/HU-05-auditoria-soft-delete`, creada desde `develop` (`c33632a`) e integrada primero en `main` por PR #2; cerrada desde `release/v0.5.0` con tag `v0.5.0`. Alcance: [`docs/phases/FASE-4-auditoria-cierre.md`](phases/FASE-4-auditoria-cierre.md). El cierre completo (numerales 7-9) se resume en la sección «Cierre Fase 4: entorno reproducible y verificación» de esta bitácora y en el apartado 10 del documento de fase.

## Backend implementado

| Archivo / migración | Contenido |
|---|---|
| `V9__create_audit_global_indexes.sql` | Índices en `occurred_at`, `user_id` y `action_type` para la consulta global paginada. |
| `DocumentStateMachine.java` | `DELETE` permitido solo en `DRAFT`/`CHANGES_REQUESTED` y por el dueño del documento o un ADMIN. |
| `DocumentDeletedEvent.java` + `DocumentService.java` | Soft delete (`deleted_at`) con evento `DELETED` registrado en `BEFORE_COMMIT`; metadata canónica `original_filename` y `comment_text` (se conservan los alias `filename`/`comment` para no romper la UI actual). |
| `DocumentController.java` | `DELETE /api/documents/{id}` → **204**; `GET /api/documents/{id}/audit` → lista de eventos ordenada cronológicamente, incluidos los de documentos eliminados. |
| `AuditController.java`, `AuditService.java` | `GET /api/audit` solo `ROLE_ADMIN`, con `userId`, `actionType`, `from`, `to`, `page` y `size`; respuesta `AuditPageResponse` con títulos resueltos incluso para documentos eliminados. |
| `DocumentAuditRepository.java` | `findFiltered(...)` con `Specification` (el JPQL con parámetros nulos fallaba en PostgreSQL: `could not determine data type of parameter $5`). |
| `AuditServiceTest.java` | Auditoría de eliminados, filtros, paginación y acción `DELETED`. |

Contratos nuevos: `DELETE /api/documents/{id}`, `GET /api/documents/{id}/audit` y `GET /api/audit?userId=&actionType=&from=&to=&page=&size=`. `REJECTED` sigue siendo una acción de auditoría, nunca un estado. No existen endpoints de escritura sobre `document_audits`: el trigger V6 las rechaza.

## Verificación 4.1 (29-11-2026)

| Comprobación | Resultado |
|---|---|
| Gates previos | `develop` en `c33632a`, tags `v0.2.0`/`v0.3.0`/`v0.4.0`, árbol limpio y `.\backend\mvnw.cmd clean verify` en verde (59 tests). |
| `.\backend\mvnw.cmd clean verify` | `BUILD SUCCESS`, **71 tests Java** en verde. |
| Flyway con PostgreSQL real | V1–**V9** aplicados, `ddl-auto: validate` OK. |
| E2E con PostgreSQL 16.16 + LocalStack 4.13.1 | **21 comprobaciones HTTP en verde**: soft delete → 204, detalle 404, ausencia en listado de carpeta, `DELETE` duplicado 404, timeline DESC con `DELETED`, `/api/audit` filtrado y paginado, 403 a UPLOADER, 400 por filtros inválidos y trigger append-only rechazando un `UPDATE`. |
| Frontend (sin cambios) | `npm run build` OK y `npm test -- --watch=false` → **24 specs / 106 tests Vitest**; el campo adicional `documentTitle` es ignorado por TypeScript y los alias conservan la UI actual. |

> Los datos de esta verificación permanecen en la BD local porque `document_audits` es append-only. Esta comprobación corresponde solo al numeral 4.1; el frontend y el cierre de fase se documentan a continuación.

## Frontend y cierre (30-11-2026)

| Comprobación | Resultado |
|---|---|
| Numerales 5 y 6 | `AuditTimelineComponent`, pestaña "Historial", `ConfirmDialogComponent`, borrado desde el detalle, `GlobalAuditComponent` en `/audit` y tests de guards/interceptores/validadores completados. |
| Testcontainers (§6.1) | `AuditFlowIT` cubre login/RBAC, alta de usuario, carpeta, upload v1, comentario, envío, devolución, nueva versión, aprobación, soft delete, rollback sin auditoría y trigger append-only. |
| `npm run build` | OK; único aviso de presupuesto ya existente (646,35 kB > 500 kB). |
| `npm test -- --watch=false` | **28 specs / 139 tests Vitest** en verde. |
| E2E de Fase 4 | **29 comprobaciones HTTP** con `scripts/e2e-fase4.mjs` contra PostgreSQL, LocalStack y API reales; secuencia `UPLOAD → SENT_TO_REVIEW → REJECTED → COMMENT → NEW_VERSION → SENT_TO_REVIEW → APPROVED → COMMENT`. |
| Corrección de cierre | `FileProperties.maxSizeBytes()` pasa de `102 * 1024` a `1024 * 1024`; el límite es exactamente 20 MB y la paginación global conserva los filtros. |
| Gates de release (30-11-2026) | Repetidos en `release/v0.5.0`: `.\mvnw.cmd clean verify` → BUILD SUCCESS (**98 tests unitarios + 4 IT** con Testcontainers, Flyway V1-V9); `npm run build` OK (mismo aviso de presupuesto, 646,35 kB > 500 kB); `npm test -- --watch=false` → **28 specs / 139 tests** Vitest. |

**Estado:** DoD y riesgos de los numerales 8 y 9 verificados. Fase 4 cerrada y publicada en `v0.5.0`: integrada en `develop` y `main`, tag anotado `v0.5.0` y rama `release/v0.5.0` eliminada tras el merge.
