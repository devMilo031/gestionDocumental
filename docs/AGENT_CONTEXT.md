# Contexto Técnico y Arquitectura del Proyecto

Este documento define las reglas obligatorias que los agentes deben seguir al implementar las historias de usuario ubicadas en `docs/stories/`.

## 1. Stack Tecnológico
- **Base de Datos:** PostgreSQL 16+
- **Backend:** Java 21 + Spring Boot 3.x
  - Spring Web (REST API)
  - Spring Data JPA / Hibernate
  - Spring Security + JWT (Stateless)
  - Flyway o Liquibase para migraciones SQL
  - Lombok + MapStruct (opcional para DTOs)
- **Frontend:** Angular 17+ (Standalone Components, Signals, Reactive Forms)
  - Angular Material o TailwindCSS (definir uno solo)
  - HttpClient con Interceptors para inyección de token JWT y manejo de errores.

## 2. Convenciones de Base de Datos (PostgreSQL)
- Nombres de tablas y columnas en `snake_case` y en plural (ej. `users`, `documents`, `document_audits`, `folders`).
- Todas las tablas deben incluir columnas de auditoría básica: `created_at` (TIMESTAMP), `updated_at` (TIMESTAMP).
- **Jerarquía de carpetas (HU-06):** Implementar mediante auto-referencia (`parent_id` FK a `folders.id`) y opcionalmente un campo `path` (ej. `/1/4/12/`) para consultas rápidas de subárboles.
- **Almacenamiento de archivos:** Guardar los binarios en sistema de archivos local (`/uploads`) o S3/MinIO, y almacenar en PostgreSQL únicamente los metadatos, ruta, versión y hash.

## 3. Convenciones de Backend (Spring Boot)
- Arquitectura en capas por dominio o técnica: `controller`, `service`, `repository`, `entity`, `dto`, `security`, `exception`.
- Nunca exponer entidades JPA directamente en los Controllers; usar siempre `RequestDTO` y `ResponseDTO` (Java `records`).
- Manejo global de excepciones con `@RestControllerAdvice` devolviendo formato estándar RFC 7807 (`ProblemDetail`).
- **Seguridad (HU-01 y HU-02):**
  - Roles exactos en BD y Spring Security: `ROLE_UPLOADER`, `ROLE_ADMIN`, `ROLE_APPROVER`.
  - Proteger endpoints con `@PreAuthorize("hasRole('...')")`.
- **Auditoría (HU-05):** Implementar preferiblemente mediante Spring Events (`ApplicationEventPublisher` + `@TransactionalEventListener`) o AOP para desacoplar el registro de trazabilidad de la lógica de negocio.

## 4. Convenciones de Frontend (Angular)
- Usar `Standalone Components` y `Reactive Forms` con validaciones sincronizadas con el backend.
- Rutas protegidas mediante `CanActivateFn` (Functional Guards) verificando autenticación y rol del usuario.
- Interceptor HTTP funcional (`HttpInterceptorFn`) para adjuntar el header `Authorization: Bearer <token>` y redirigir a `/login` en respuestas `401`.
- Estructura por features: `src/app/features/auth`, `src/app/features/folders`, `src/app/features/documents`, `src/app/features/approvals`, `src/app/features/admin`, `src/app/features/audit`.