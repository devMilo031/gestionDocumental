# AGENTS.md — gestiónDocumental

## Qué es el proyecto (contexto estable)

- **Objetivo:** sistema de gestión documental con autenticación JWT, control de acceso por roles, carpetas jerárquicas, documentos versionados y trazabilidad de auditoría. No es un gestor de usuarios ni un blog: la unidad central es el **documento** y su ciclo de vida.
- **Flujo funcional:** usuarios/RBAC → carpetas (`parent_id` + `path` materializado) → carga de archivos (v1 `DRAFT`, SHA-256, S3/LocalStack) → envío a revisión (`IN_REVIEW`) → aprobación (`APPROVED`) o devolución (`CHANGES_REQUESTED`) con comentarios → nueva versión → auditoría append-only. El borrado definitivo llega en Fase 4.
- **Estados del documento:** `DRAFT` → `IN_REVIEW` → `APPROVED` o `CHANGES_REQUESTED` → (nueva versión) `DRAFT`. La única fuente de verdad de transiciones es `DocumentStateMachine`; ningún controller cambia `status`. `REJECTED` es una **acción de auditoría**, no un estado.
- **Roles cerrados:** `ROLE_ADMIN`, `ROLE_UPLOADER`, `ROLE_APPROVER`. `REVIEWER` es solo etiqueta visible en la UI ("Revisión y Aprobación"), nunca un rol en BD ni en código.
- **Stack y puertos:** backend REST Java 21 + Spring Boot 3 + PostgreSQL/Flyway + S3/LocalStack (`:8080`, `:4566`); frontend SPA Angular 22 standalone + Signals + Reactive Forms + Material (`:4200`); infra local con Docker Desktop/WSL2.
- **Mapa rápido del código:** `backend/src/main/java/com/gestiondocumental/{config,security,exception,common,auth,users,folders,documents,reviews,audit}` con Controller → Service → Repository y DTOs `record`. Frontend en `frontend/src/app/{core,features,shared}`: `core` tiene guards/interceptors/layout/models/services/utils; `features` tiene `admin`, `approvals`, `audit`, `auth`, `documents`, `folders`.
- **Fuentes de verdad:** `docs/AGENT_CONTEXT.md` (convenciones), `docs/PLAN_IMPLEMENTACION.md`, `docs/phases/FASE-N-*.md`, `docs/stories/HU-*.md` y el apartado "Estado actual" de `README.md`. Este archivo es el índice operativo, no sustituye a esos documentos.

## Estado y fuentes
- Estado verificado (26-11-2026): Fase 2 publicada en `v0.3.0`; `main`/`develop` sincronizados con `origin`. **Fase 3 backend (HU-03 + HU-04) implementada** en las ramas apiladas `feature/HU-03-envio-revision` → `feature/HU-04-revision-aprobacion`, sin merge ni push; pendiente el frontend (apartado 7 de la fase). Antes de asumir el estado, corre `git log --oneline --decorate -10`, `git tag -l` y `git branch -avv`.
- Si una regla no está clara: `docs/AGENT_CONTEXT.md` → `docs/PLAN_IMPLEMENTACION.md` → `docs/phases/FASE-N-*.md` → `docs/stories/HU-*.md`. `README.md` ("Estado actual") acumula las verificaciones ejecutadas. No hay `opencode.json` ni CI.
- Decisiones cerradas: roles `ROLE_ADMIN`/`ROLE_UPLOADER`/`ROLE_APPROVER` (`REVIEWER` es solo etiqueta de UI); Java 21 + Spring Boot 3 + Flyway; Angular 22 standalone + Signals + Reactive Forms + Material (no Tailwind); binarios en S3/LocalStack (`gestion-documental`); JWT en `sessionStorage`.

## Comandos verificados
- Infra: `docker compose up -d` / `docker compose ps`. LocalStack fijado a `4.13.1` (no usar `latest`: exige token). Si falta el bucket: `awslocal s3 mb s3://gestion-documental` y `awslocal s3api put-bucket-cors --bucket gestion-documental --cors-configuration file://cors.json`. Si `awslocal` no está en PATH: `%APPDATA%\Python\Python314\Scripts\awslocal.bat`.
- Backend: `.\backend\mvnw.cmd clean verify` (59 tests Java tras Fase 3 backend; ejecutar desde `backend/` porque el wrapper necesita el `pom.xml` del directorio) · `.\backend\mvnw.cmd spring-boot:run` · `curl.exe http://localhost:8080/actuator/health`. Un test: `.\backend\mvnw.cmd -Dtest=FolderServiceTest test`.
- Frontend: `cd frontend`, `npm run build`, `npm test -- --watch=false`, `npm start -- --port 4200`. Un spec: `npm test -- --watch=false --include=src/app/app.routes.spec.ts`; un nombre: añadir `--filter=Nombre`. `ng test` usa `@angular/build:unit-test` + Vitest y por defecto queda en watch en TTY: pasa siempre `--watch=false`. No hay script de lint; `.prettierrc` existe pero no se invoca.
- Gates manuales antes de mergear en `develop` y antes del merge de release (no hay CI, no crear workflows): backend verify + frontend build + tests; anotar resultados en el PR.

## Backend
- Paquetes `com.gestiondocumental.{config,security,exception,common,auth,users,folders,documents,reviews,audit}`; Controller → Service → Repository; DTOs `record`; nunca exponer entidades JPA ni `password_hash`. Errores con `ProblemDetail` (RFC 7807) y extensión `code`/`errors`.
- `SecurityConfig`: STATELESS, CSRF off, CORS solo `http://localhost:4200`, públicos `/api/auth/**` y `/actuator/health`. `@PreAuthorize("hasRole('ADMIN')")` ya añade `ROLE_`: no escribir `hasRole('ROLE_ADMIN')`.
- El filtro JWT recarga el usuario desde BD en cada petición: cambio de rol/estado con efecto inmediato (HU-07). `/api/auth/login` queda fuera del filtro y de ambos interceptores para evitar bucle 401.
- `ddl-auto: validate` + Flyway en `classpath:db/migration` (**V1-V8**): V7 crea `document_comments` y V8 añade `documents.version` para `@Version`. Toda tabla/columna nueva necesita un `Vn__*.sql` con número creciente (no reintroducir una V7 después de aplicar V8). Seed ADMIN solo para desarrollo; `SEED_ADMIN_*` aplica solo antes del primer arranque (Flyway no reejecuta V2).
- Carpetas: `UNIQUE (name, COALESCE(parent_id, 0))`; `path` materializado es `NOT NULL`, se inicializa `/` y se recalcula tras el primer `save` (el ID no existe antes).
- Carga: cada archivo → documento independiente v1 `DRAFT`; SHA-256; clave `documents/{folder}/{doc}/v1/...`; pdf/docx/xlsx, 20 MB; compensación S3 en `afterCompletion` si la transacción no hace commit. Descarga = `200 {"url":"..."}` presignada 15 min. `S3Client` usa `endpoint`, `S3Presigner` usa `public-endpoint`; ambos con `pathStyleAccessEnabled(true)`. Mantener `FileStorageService` para tests.
- Auditoría: publicar eventos y registrarlos con `@TransactionalEventListener(BEFORE_COMMIT)`; `document_audits` append-only (trigger V6 + `@Immutable`: sin esa anotación Hibernate intenta `UPDATE` y el trigger rechaza la subida). `REJECTED` es acción de auditoría; `CHANGES_REQUESTED` es estado.
- Fase 3 backend (implementada, pendiente de merge): `DocumentStateMachine` centraliza `SEND_TO_REVIEW`/`APPROVE`/`RETURN`/`NEW_VERSION`/`DELETE` y recibe `CurrentUser.Actor`; devolución exige comentario; `IN_REVIEW`/`APPROVED` bloquean edición y nuevas versiones por API; `@Version` → 409 `DOCUMENT_CONFLICT`. Endpoints: `POST /api/documents/{id}/send-to-review`, `GET /api/documents/review-queue`, `POST /{id}/approve`, `POST /{id}/return`, `POST /{id}/versions`, `POST|GET /{id}/comments`. Eventos unificados en `DocumentAuditEvent(Action.{SENT_TO_REVIEW,APPROVED,REJECTED,COMMENT,NEW_VERSION})` con metadata que incluye el comentario cuando aplica.
- `application-test.yml` prepara Testcontainers JDBC (`jdbc:tc:postgresql:16:///...`) y bucket `gestion-documental-test`; los 59 tests actuales son JUnit + Mockito y no requieren Docker. La verificación E2E con PostgreSQL/LocalStack reales sigue pendiente porque Docker estaba apagado.

## Frontend
- `TokenService` es el único acceso a `sessionStorage`; `AuthService` expone signals. 401 limpia sesión y navega a `/login?returnUrl=...`; 403 muestra mensaje; `/api/auth/login` excluido de los interceptores.
- `app.config.ts` registra `authInterceptor` → `errorInterceptor`; conservar `provideAnimationsAsync()` aunque esté deprecado (lo exige la tarea 4.4).
- `app.routes.ts` ya tiene el layout protegido y las seis features lazy: completa `features/*/*.routes.ts`, no crees rutas paralelas. Hoy `admin`, `folders`, `documents` y `audit` tienen componentes reales/esqueletos; `approvals` sigue con `PlaceholderComponent`. El frontend de Fase 3 (apartado 7: diálogo de envío, detalle con versiones/historial y bandeja de aprobación) está pendiente; el backend ya expone los endpoints.
- Menú filtrado por `currentUser().role`; no existe `ROLE_REVIEWER` en código.
- Tests: Vitest + TestBed; `app.routes.spec.ts` usa `RouterTestingHarness`. `curl` a `/forbidden` devuelve el `index.html`: la redirección es client-side, no del servidor.

## GitFlow
- `main` solo código publicado (tag de fase); `develop` es la base de todo trabajo nuevo. Nunca push directo: todo entra por PR con merge commit (`--no-ff`, nunca squash).
- Ramas: `feature/HU-NN-slug` y `feature/FASE-N-slug` desde/hacia `develop`; `release/vX.Y.Z` desde `develop` a `main` y `develop`; `hotfix/vX.Y.Z-slug` desde `main` a ambas (termina en tag patch); `docs/slug` y `chore/slug` desde/hacia `develop`.
- Unidad de trabajo = HU: backend + frontend + migración + tests de esa HU en la misma rama/PR. No mezclar HUs en un commit; ningún commit que no compile.
- Commits Conventional Commits `<type>(<scope>): <descripción>` con pie `Refs: HU-XX` o `Refs: FASE-N`. Scopes: `auth`, `users`, `folders`, `documents`, `reviews`, `audit`, `frontend`, `infra`.
- Tags anotados solo en `main` al cerrar fase: `v0.3.0` Fase 2, `v0.4.0` Fase 3, `v0.5.0` Fase 4, `v1.0.0` estable. Mergear el release en `main` y `develop`, borrar la rama y `git push origin main develop --tags`.
- Trabajo actual: ramas apiladas `feature/HU-03-envio-revision` (`8b25b46`) → `feature/HU-04-revision-aprobacion` (`284de18`); mergear en ese orden con `--no-ff`. No hay `gh` CLI instalado y no se hizo push. Si aparece un cambio sin commitear en este archivo, preguntar antes de sobrescribirlo: suele ser contexto del usuario.
- `.gitattributes` normaliza LF en el índice (`*.cmd`/`*.bat` CRLF, `*.sh` LF); mantener `core.autocrlf=false` local (verificado).
