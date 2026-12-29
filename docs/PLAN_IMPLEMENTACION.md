# Plan de implementación — Sistema de Gestión Documental

Este documento es el índice del plan. Cada fase tiene su propio archivo en [`docs/phases/`](phases/) con tareas, contratos, reglas de negocio, estructura de archivos y criterios de verificación. La fuente de verdad técnica es [`AGENT_CONTEXT.md`](AGENT_CONTEXT.md); las historias están en [`stories/`](stories/).

## Decisiones cerradas

| Tema | Decisión |
|---|---|
| Base de datos | PostgreSQL 16+ |
| Backend | Java 21 + Spring Boot 3.x (Web, Data JPA, Security, Validation, Flyway, AWS SDK v2, JWT) |
| Frontend | Angular 17+ standalone, Signals, Reactive Forms, Angular Material |
| Roles | `ROLE_ADMIN`, `ROLE_UPLOADER`, `ROLE_APPROVER` (BD, JWT y Spring Security). "Revisión y Aprobación" es solo la etiqueta visible en UI. |
| Migraciones | Flyway, archivos `Vn__descripcion.sql` en `backend/src/main/resources/db/migration` |
| Binarios | S3 local con **VersityGW sobre WSL2 + Docker** (volumen `s3-data`; sustituye a LocalStack desde 2026-12-16); PostgreSQL guarda únicamente metadatos, clave de objeto, versión, hash y tamaño |
| Auditoría | `ApplicationEventPublisher` + `@TransactionalEventListener(phase = BEFORE_COMMIT)` para que el insert quede en la misma transacción (CU-05) |
| Errores | `@RestControllerAdvice` con `ProblemDetail` (RFC 7807) |
| DTOs | Java `records` de Request/Response; **nunca** exponer entidades JPA en controllers |
| JWT en el cliente | `sessionStorage` + signal en `AuthService` |

## Trazabilidad historia → fase

| Historia | Fase principal | Detalles |
|---|---|---|
| HU-01 Inicio de sesión | Fase 1 | Login, JWT, manejo de credenciales inválidas e inactivas |
| HU-02 RBAC | Fase 1 | Roles en BD/JWT, `@PreAuthorize`, guards y ocultamiento de UI |
| HU-03 Enviar a revisión | Fase 3 | Transición `DRAFT`/`CHANGES_REQUESTED` → `IN_REVIEW` |
| HU-04 Aprobar/devolver | Fase 3 | Dictamen, comentarios obligatorios en devolución |
| HU-05 Trazabilidad | Fase 2 (núcleo) + Fase 4 (consulta y cierre) | Eventos, versiones, soft delete, timeline |
| HU-06 Carpetas y carga | Fase 2 | Árbol, breadcrumbs, upload a S3, v1 `DRAFT` |
| HU-07 Administración de usuarios | Fase 1 | Alta/edición, seed ADMIN |

## Fases

1. [FASE 0 — Infraestructura y cimientos](phases/FASE-0-infraestructura.md)
2. [FASE 1 — Usuarios, autenticación y RBAC](phases/FASE-1-usuarios-autenticacion-rbac.md)
3. [FASE 2 — Carpetas, carga y auditoría base](phases/FASE-2-carpetas-carga-auditoria.md)
4. [FASE 3 — Flujo de revisión y aprobación](phases/FASE-3-flujo-revision-aprobacion.md)
5. [FASE 4 — Auditoría completa y cierre](phases/FASE-4-auditoria-cierre.md)
6. [FASE 5 — Estilo visual del frontend](phases/FASE-5-estilo-visual.md)

Dependencia: `Fase 0 → Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 5`. La Fase 5 solo toca el frontend y se publicó como `v0.6.0`. Después solo queda la preparación para el portafolio (`v0.7.0`): Docker Compose completo, datos de demostración y README; no se prevé `v1.0.0`. La infraestructura de auditoría de la Fase 2 debe existir antes de cualquier escritura de documentos para no perder eventos.

## Convenciones globales (aplican en todas las fases)

### Base de datos
- Tablas y columnas en `snake_case` y plural: `users`, `folders`, `documents`, `document_versions`, `document_comments`, `document_audits`.
- Todas las tablas incluyen `created_at` y `updated_at` (`TIMESTAMPTZ`, valor por defecto `now()`), porque el timestamp de auditoría debe ser UTC inequívoco.
- Jerarquía de carpetas con `parent_id` auto-referencial y `path` materializado (`/1/4/12/`).
- Los binarios **nunca** se guardan en PostgreSQL; solo la clave de objeto S3 y sus metadatos.

### Backend
- Paquetes por dominio: `auth`, `users`, `folders`, `documents`, `reviews`, `audit`, más `config`, `security`, `exception`, `common`.
- Capas: `controller` → `service` → `repository`, con `entity`, `dto`, `mapper` y `event` por dominio.
- Seguridad: `SecurityFilterChain` stateless, `@EnableMethodSecurity`, `@PreAuthorize("hasRole('...')")`. Spring ya añade el prefijo `ROLE_`, así que se escribe `hasRole('ADMIN')`.
- Respuestas de error con `ProblemDetail`: `type`, `title`, `status`, `detail`, `instance` y extensiones `code`/`errors` cuando aplique.
- Convención de código de error: `AUTH_INVALID_CREDENTIALS`, `AUTH_ACCOUNT_DISABLED`, `USER_EMAIL_TAKEN`, `FOLDER_DUPLICATE_NAME`, `DOCUMENT_INVALID_STATE`, `DOCUMENT_LOCKED`, `COMMENT_REQUIRED`, `FILE_INVALID_TYPE`, `FILE_TOO_LARGE`, `RESOURCE_NOT_FOUND`.

### Frontend
- Estructura: `src/app/core`, `src/app/features/{auth,folders,documents,approvals,admin,audit}`, `src/app/shared`.
- Componentes standalone, rutas `loadComponent`/`loadChildren`, estado con `signals`, formularios reactivos con validadores equivalentes a los del backend.
- Interceptores funcionales: `authInterceptor` (Bearer token, excluye `/api/auth/login`) y `errorInterceptor` (401 → `/login` con `returnUrl`, 403 → mensaje, resto → `ProblemDetail.detail`).
- Guards funcionales: `authGuard` y `roleGuard(['ROLE_X'])` implementados con `CanActivateFn`.

### Pruebas
- Backend: JUnit 5 + Mockito para servicios y máquina de estados; `@SpringBootTest` + Testcontainers (PostgreSQL y LocalStack) para integración.
- Frontend: Jasmine/Karma o Vitest para guards, interactores y formularios.
- E2E: flujo completo `login → crear carpeta → subir → enviar a revisión → aprobar`.

## Comandos de verificación habituales

```bash
# Infraestructura
docker compose ps
docker compose exec storage ls /data

# Backend
./mvnw clean verify

# Frontend
npm run build
npm test -- --watch=false
```
