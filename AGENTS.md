# AGENTS.md

## Estado y fuentes

- Fase 1 completada y verificada (19 tests Java y 48 tests Vitest en verde). Siguiente trabajo: Fase 2 (carpetas, carga y auditoría). Repo Git inicializado con remoto `origin`, tag `v0.2.0`; aún no hay CI ni `opencode.json`.
- Si una regla no está clara, leer en este orden: `docs/AGENT_CONTEXT.md` → `docs/PLAN_IMPLEMENTACION.md` → `docs/phases/FASE-N-*.md` → `docs/stories/HU-*.md`. El `README.md` registra lo ejecutado en Fase 0 y Fase 1.
- Decisiones cerradas (no reabrir): roles `ROLE_ADMIN` / `ROLE_UPLOADER` / `ROLE_APPROVER` (`REVIEWER` es solo etiqueta de UI "Revisión y Aprobación"), Java 21 + Spring Boot 3 + Flyway, Angular standalone + Signals + Reactive Forms + **Angular Material** (no Tailwind), binarios en S3/LocalStack (`gestion-documental`), JWT en `sessionStorage`.

## Control de versiones

- Repo en `main`, remoto `origin` → `https://github.com/devMilo031/gestionDocumental.git`. Estado actual etiquetado como `v0.2.0` (Fase 1).
- Convención: Conventional Commits (`feat(auth): ...`, `fix(folders): ...`, `docs: ...`, `test: ...`, `chore: ...`). Ramas por fase/HU: `feature/FASE-2-...`, `hu/HU-08-...`.
- SemVer por fase: `v0.1.0` Fase 0, `v0.2.0` Fase 1, `v0.3.0` Fase 2, `v0.4.0` Fase 3, `v0.5.0` Fase 4, `v1.0.0` release estable. Como no hubo historial previo, Fase 0 queda incluida en el snapshot inicial `v0.2.0`.
- `.gitattributes` normaliza LF en el índice; `*.cmd`/`*.bat` se fuerzan a CRLF y `*.sh` a LF. `core.autocrlf=false` local evita ruido en Windows/WSL2.

## Comandos que funcionan

- Raíz: `docker compose up -d`, `docker compose ps`; crear bucket con `awslocal s3 mb s3://gestion-documental` y aplicar CORS con `cors.json`. Si `awslocal` no está en PATH, usar `%APPDATA%\Python\Python314\Scripts\awslocal.bat`. LocalStack está fijado a `4.13.1` (las imágenes `latest` 2026.x piden token). Se usa Docker Desktop con backend WSL2: `localhost:4566` es estable; si se cambia a Docker Engine puro, hay que actualizar `hosts` y `storage.s3.*`.
- Backend: `cd backend`, `.\mvnw.cmd clean verify`, `.\mvnw.cmd spring-boot:run`, `curl.exe http://localhost:8080/actuator/health`. `verify` ejecuta 19 tests Java (JUnit 5 + Mockito, sin Docker). `ddl-auto: validate` + Flyway en `classpath:db/migration` con `V1__create_users.sql` y `V2__seed_admin.sql`; toda tabla nueva necesita un `Vn__*.sql`.
- Frontend: `cd frontend`, `npm run build`, `npm test -- --watch=false`, `npm start -- --port 4200`. 12 specs / 48 tests Vitest (para uno solo: `npm test -- --watch=false --include=src/app/app.routes.spec.ts`). No hay script de lint/format: `.prettierrc` existe pero no se invoca.
- Tests backend: los 19 actuales son JUnit 5 + Mockito (sin Docker). `application-test.yml` ya prepara Testcontainers por JDBC (`jdbc:tc:postgresql:16:///gestion_documental`) y bucket `gestion-documental-test` para cuando se necesite BD real; requiere Docker corriendo.

## Backend: trampas

- Paquetes `com.gestiondocumental.{config,security,exception,common,auth,users,folders,documents,reviews,audit}`. Controller → Service → Repository; DTOs `record`; nunca exponer entidades JPA ni `password_hash`. Errores con `ProblemDetail` (RFC 7807) y extensión `code`/`errors` desde `GlobalExceptionHandler`.
- `SecurityConfig` es STATELESS, CSRF off, CORS solo `http://localhost:4200`, públicos `/api/auth/**` y `/actuator/health`. `@PreAuthorize("hasRole('ADMIN')")` ya añade el prefijo `ROLE_`: no escribir `hasRole('ROLE_ADMIN')`.
- El filtro JWT recarga el usuario desde BD en cada petición (HU-07: cambio de rol/estado con efecto inmediato, verificado por API).
- `S3Properties` es un `record` con prefijo `storage.s3`; el `S3Client` usa `pathStyleAccessEnabled(true)`. Las URLs presignadas de descarga deben usar `public-endpoint`, no `endpoint`. Mantener la interfaz `FileStorageService` para tests.
- Auditoría: publicar eventos y registrarlos con `@TransactionalEventListener(phase = BEFORE_COMMIT)` (no el `AFTER_COMMIT` por defecto); `document_audits` es append-only (trigger en BD, sin endpoints de edición/borrado); `REJECTED` es la acción de auditoría, `CHANGES_REQUESTED` el estado resultante.
- Unicidad de carpetas por nivel: `UNIQUE (name, COALESCE(parent_id, 0))` en PostgreSQL (un índice único normal trata `NULL` como distinto).
- Fase 3: centralizar transiciones en `DocumentStateMachine`; ningún controller cambia `status`; devolución exige comentario; `IN_REVIEW`/`APPROVED` bloquean edición/borrado; usar `@Version` para concurrencia.
- `pom.xml` se escribió a mano: Boot 3.5.16, BOM de AWS SDK v2 explícito y `flyway-database-postgresql`; no regenerarlo con Initializr (hoy solo genera Boot 4).

## Frontend: trampas

- Generado con Angular CLI 22.2.1 y `--file-name-style-guide=2016`; es Angular 22 (cumple "17+"), Material 22 con tema `azure-blue` y Material Symbols. `provideAnimationsAsync()` está deprecado desde v20.2 pero se conserva porque la tarea 4.4 lo exige.
- `TokenService` es el único acceso a `sessionStorage`; `AuthService` expone signals. `/api/auth/login` debe seguir excluido de ambos interceptores para no crear un bucle 401.
- `app.routes.ts` ya tiene el layout protegido y las rutas lazy de las seis features; `admin.routes.ts` está implementado en Fase 1 y los demás `features/*/*.routes.ts` siguen con `PlaceholderComponent` hasta su fase. Completar esos archivos, no crear rutas paralelas.
- El menú de `MainLayoutComponent` se filtra por `currentUser().role`; no existe rol `REVIEWER` en código.
- Los tests son Vitest + TestBed; `app.routes.spec.ts` usa `RouterTestingHarness` para comprobar redirecciones client-side. `curl` a `/forbidden` devuelve el `index.html` de la SPA: la redirección la hace el router, no el servidor.
