# AGENTS.md — gestiónDocumental

## Qué es el proyecto (contexto estable)

- **Objetivo:** sistema de gestión documental con autenticación JWT, control de acceso por roles, carpetas jerárquicas, documentos versionados y trazabilidad de auditoría. No es un gestor de usuarios ni un blog: la unidad central es el **documento** y su ciclo de vida.
- **Flujo funcional:** usuarios/RBAC → carpetas (`parent_id` + `path` materializado) → carga de archivos (v1 `DRAFT`, SHA-256, S3/VersityGW) → envío a revisión (`IN_REVIEW`) → aprobación (`APPROVED`) o devolución (`CHANGES_REQUESTED`) con comentarios → nueva versión → auditoría append-only. El borrado implementado en Fase 4 es lógico (`deleted_at`), no definitivo.
- **Estados del documento:** `DRAFT` → `IN_REVIEW` → `APPROVED` o `CHANGES_REQUESTED` → (nueva versión) `DRAFT`. La única fuente de verdad de transiciones es `DocumentStateMachine`; ningún controller cambia `status`. `REJECTED` es una **acción de auditoría**, no un estado.
- **Roles cerrados:** `ROLE_ADMIN`, `ROLE_UPLOADER`, `ROLE_APPROVER`. `REVIEWER` es solo etiqueta visible en la UI ("Revisión y Aprobación"), nunca un rol en BD ni en código.
- **Stack y puertos:** backend REST Java 21 + Spring Boot 3 + PostgreSQL/Flyway + S3/VersityGW (`:8080`, `:4566`); frontend SPA Angular 22 standalone + Signals + Reactive Forms + Material (`:4200`); infra local con Docker Desktop/WSL2.
- **Fuentes de verdad:** `docs/AGENT_CONTEXT.md` (convenciones), `docs/PLAN_IMPLEMENTACION.md`, `docs/phases/FASE-N-*.md`, `docs/stories/HU-*.md` y el apartado "Estado actual" de `README.md`. Este archivo es el índice operativo, no sustituye a esos documentos.

## Estado y fuentes
- Antes de asumir el estado, corre `git log --oneline --decorate -10`, `git tag -l` y `git branch -avv`.
- Última versión: **`v0.6.0`** (28-12-2026), Fase 5: estilo visual del frontend y modo oscuro. Gates: backend 98 + 4 IT, frontend 32 specs / 176 tests. Los PR #4 y #5 entraron directos a `main` (misma desviación que #1 y #2); al abrir un PR, comprueba que la base sea `develop`.
- Si una regla no está clara: `docs/AGENT_CONTEXT.md` → `docs/PLAN_IMPLEMENTACION.md` → `docs/phases/FASE-N-*.md` → `docs/stories/HU-*.md`. `README.md` ("Estado actual") acumula las verificaciones ejecutadas. No hay `opencode.json` ni CI.
- Decisiones cerradas: roles `ROLE_ADMIN`/`ROLE_UPLOADER`/`ROLE_APPROVER` (`REVIEWER` es solo etiqueta de UI); Java 21 + Spring Boot 3 + Flyway; Angular 22 standalone + Signals + Reactive Forms + Material (no Tailwind); binarios en S3 (`gestion-documental`), servido en local por VersityGW; JWT en `sessionStorage`.

## Comandos verificados
- Infra: `docker compose up -d` / `docker compose ps`. El servicio `storage` (`versity/versitygw:v1.12.0`, `:4566`) crea el bucket y aplica CORS al arrancar, y guarda los archivos en el volumen `s3-data`: sobreviven a `docker compose down`, pero **no** a `down -v`, que borra también la BD. Sustituye a LocalStack, cuya edición community perdía los archivos al recrear el contenedor; solo `AuditFlowIT` sigue usando LocalStack `4.13.1` (no usar `latest`: exige token).
- Backend: `.\backend\mvnw.cmd clean verify` (98 tests unitarios + 4 IT tras Fase 4; ejecutar desde `backend/` porque el wrapper necesita el `pom.xml` del directorio) · `.\backend\mvnw.cmd spring-boot:run` · `curl.exe http://localhost:8080/actuator/health`. Un test: `.\backend\mvnw.cmd -Dtest=FolderServiceTest test`.
- Frontend: `cd frontend`, `npm run build`, `npm test -- --watch=false`, `npm start -- --port 4200` (`proxy.conf.json` en `angular.json` redirige `/api` a `:8080`; el backend debe estar arriba para login desde el navegador). Un spec: `npm test -- --watch=false --include=src/app/app.routes.spec.ts`; un nombre: añadir `--filter=Nombre`. `ng test` usa `@angular/build:unit-test` + Vitest y por defecto queda en watch en TTY: pasa siempre `--watch=false`. No hay script de lint; `.prettierrc` existe pero no se invoca.
- Gates manuales antes de mergear en `develop` y antes del merge de release (no hay CI, no crear workflows): backend verify + frontend build + tests; anotar resultados en el PR.

## Backend
- Paquetes `com.gestiondocumental.{config,security,exception,common,auth,users,folders,documents,reviews,audit}`; Controller → Service → Repository; DTOs `record`; nunca exponer entidades JPA ni `password_hash`. Errores con `ProblemDetail` (RFC 7807) y extensión `code`/`errors`.
- `SecurityConfig`: STATELESS, CSRF off, CORS solo `http://localhost:4200`, públicos `/api/auth/**` y `/actuator/health`. `@PreAuthorize("hasRole('ADMIN')")` ya añade `ROLE_`: no escribir `hasRole('ROLE_ADMIN')`.
- El filtro JWT recarga el usuario desde BD en cada petición: cambio de rol/estado con efecto inmediato (HU-07). `/api/auth/login` queda fuera del filtro y de ambos interceptores para evitar bucle 401.
- `ddl-auto: validate` + Flyway en `classpath:db/migration` (**V1-V9**): V7 crea `document_comments`, V8 añade `documents.version` para `@Version` y V9 añade índices de auditoría global. Toda tabla/columna nueva necesita un `Vn__*.sql` con número creciente (no reintroducir una V7 después de aplicar V8). Seed ADMIN solo para desarrollo; `SEED_ADMIN_*` aplica solo antes del primer arranque (Flyway no reejecuta V2).
- Carpetas: `UNIQUE (name, COALESCE(parent_id, 0))`; `path` materializado es `NOT NULL`, se inicializa `/` y se recalcula tras el primer `save` (el ID no existe antes).
- Carga: cada archivo → documento independiente v1 `DRAFT`; SHA-256; clave `documents/{folder}/{doc}/v1/...`; pdf/docx/xlsx, 20 MB; compensación S3 en `afterCompletion` si la transacción no hace commit. Descarga = `200 {"url":"..."}` presignada 15 min. `S3Client` usa `endpoint`, `S3Presigner` usa `public-endpoint`; ambos con `pathStyleAccessEnabled(true)`. Mantener `FileStorageService` para tests.
- Auditoría: publicar eventos y registrarlos con `@TransactionalEventListener(BEFORE_COMMIT)`; `document_audits` append-only (trigger V6 + `@Immutable`: sin esa anotación Hibernate intenta `UPDATE` y el trigger rechaza la subida). `REJECTED` es acción de auditoría; `CHANGES_REQUESTED` es estado.
- Fase 3 backend (implementada y publicada en `v0.4.0`): `DocumentStateMachine` centraliza `SEND_TO_REVIEW`/`APPROVE`/`RETURN`/`NEW_VERSION`/`DELETE` y recibe `CurrentUser.Actor`; devolución exige comentario; `IN_REVIEW`/`APPROVED` bloquean edición y nuevas versiones por API; `@Version` → 409 `DOCUMENT_CONFLICT`.
- `application-test.yml` prepara Testcontainers JDBC (`jdbc:tc:postgresql:16:///...`) y bucket `gestion-documental-test`; los 98 tests unitarios son JUnit + Mockito y no requieren Docker, mientras que `AuditFlowIT` añade 4 IT con Testcontainers. La verificación E2E ya se ejecutó contra PostgreSQL 16 y LocalStack reales: 51 comprobaciones en Fase 3 y 29 en Fase 4, con datos de prueba que permanecen en la BD local porque `document_audits` es append-only.

## Frontend
- `TokenService` es el único acceso a `sessionStorage`; `AuthService` expone signals. 401 limpia sesión y navega a `/login?returnUrl=...`; 403 muestra mensaje; `/api/auth/login` excluido de los interceptores.
- `app.config.ts` registra `authInterceptor` → `errorInterceptor`; conservar `provideAnimationsAsync()` aunque esté deprecado (lo exige la tarea 4.4).
- `app.routes.ts` ya tiene el layout protegido y las seis features lazy: completa `features/*/*.routes.ts`, no crees rutas paralelas. Las seis features tienen componentes reales; Fase 3 añadió el diálogo de envío, el detalle con versiones/historial y la bandeja de aprobación (`/approvals`, solo `ROLE_APPROVER`). El botón "Eliminar" del detalle quedó habilitado en Fase 4 con diálogo de confirmación (soft delete).
- Menú filtrado por `currentUser().role`; no existe `ROLE_REVIEWER` en código.
- Tests: Vitest + TestBed; `app.routes.spec.ts` usa `RouterTestingHarness`. `curl` a `/forbidden` devuelve el `index.html`: la redirección es client-side, no del servidor.

## GitFlow
- `main` solo código publicado (tag de fase); `develop` es la base de todo trabajo nuevo. Nunca push directo: todo entra por PR con merge commit (`--no-ff`, nunca squash).
- Ramas: `feature/HU-NN-slug` y `feature/FASE-N-slug` desde/hacia `develop`; `release/vX.Y.Z` desde `develop` a `main` y `develop`; `hotfix/vX.Y.Z-slug` desde `main` a ambas (termina en tag patch); `docs/slug` y `chore/slug` desde/hacia `develop`.
- Unidad de trabajo = HU: backend + frontend + migración + tests de esa HU en la misma rama/PR. No mezclar HUs en un commit; ningún commit que no compile.
- Commits Conventional Commits `<type>(<scope>): <descripción>` con pie `Refs: HU-XX` o `Refs: FASE-N`. Scopes: `auth`, `users`, `folders`, `documents`, `reviews`, `audit`, `frontend`, `infra`.
- Tags anotados solo en `main` al cerrar fase: `v0.3.0` Fase 2, `v0.4.0` Fase 3, `v0.5.0` Fase 4, `v0.5.1` correcciones, **`v0.6.0` Fase 5 (aplicado)**, `v1.0.0` estable. Mergear el release en `main` y `develop`, borrar la rama y `git push origin main develop --tags`.
- Trabajo actual: **Fase 5 (estilo visual del frontend) cerrada en `v0.6.0`**; para nuevos cambios visuales sigue la skill `.claude/skills/frontend-ameno`. Los PR hacia `develop` los aprueba manualmente el usuario. Siguiente: `v1.0.0` estable. `gh` CLI instalado y autenticado (si la terminal no lo reconoce: `C:\Program Files\GitHub CLI\gh.exe`): los PR se crean con `gh pr create --base develop` y los resultados de gates se anotan en el PR y en la documentación. Push de `main`, `develop` y tags realizado. Si aparece un cambio sin commitear en este archivo, preguntar antes de sobrescribirlo: suele ser contexto del usuario.
- `.gitattributes` normaliza LF en el índice (`*.cmd`/`*.bat` CRLF, `*.sh` LF); mantener `core.autocrlf=false` local (verificado).
