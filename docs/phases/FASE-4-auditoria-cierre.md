# FASE 4 — Auditoría completa y cierre

## 1. Objetivo

Terminar HU-05 (consulta de auditoría, timeline, versiones y soft delete), pulir la experiencia y dejar el proyecto documentado y verificado de extremo a extremo.

## 2. Historias y criterios cubiertos

- **HU-05**: registro automático de todas las acciones, control de versiones conservando el historial, soft delete que preserva integridad referencial y auditoría consultable de documentos eliminados, consulta cronológica descendente con usuario/rol/acción/versión/comentario, auditoría global para ADMIN.
- Cierre transversal: tests e2e, README, verificación de reglas de `AGENT_CONTEXT.md`.

## 3. Prerrequisitos

Fases 0-3 completadas. Los eventos `UPLOAD`, `NEW_VERSION`, `COMMENT`, `SENT_TO_REVIEW`, `APPROVED`, `REJECTED` ya se están registrando; falta `DELETED` y la presentación/consulta.

## 4. Backend

### 4.1 Tareas

- [x] `DocumentService.delete(id, currentUser)`: solo desde `DRAFT` o `CHANGES_REQUESTED` y por `created_by` o ADMIN; valida con la máquina de estados; fija `deleted_at = now()` (no `DELETE` físico); publica `DocumentDeletedEvent` con `metadata = {"title": ..., "folderId": ...}` → acción `DELETED`.
- [x] Todas las consultas de documentos (`findByFolder`, `findById`, búsqueda, bandeja) excluyen `deleted_at is not null` salvo la consulta de auditoría, que debe seguir encontrando el documento. No existe endpoint de búsqueda adicional: el explorador filtra por carpeta y la bandeja por estado/revisor, ambos con `deleted_at is null`.
- [x] `GET /api/documents/{id}/audit`: devuelve `List<AuditEntryResponse>` ordenado por `occurred_at DESC`; incluye nombre y rol del usuario (snapshot de `user_role`), versión y `metadata` con el comentario/nombre de archivo. El DTO incorpora `documentTitle`.
- [x] `GET /api/audit`: consulta global filtrable por `userId`, `actionType`, `from`, `to` y paginada; rol `ADMIN` (HU-02: supervisión general). Respuesta `AuditPageResponse` y filtros construidos con `Specification` (evita el `? is null` no tipado de PostgreSQL).
- [x] `DELETE /api/documents/{id}` → `204` (sin cuerpo) con `@PreAuthorize("hasAnyRole('UPLOADER','ADMIN')")`.
- [x] Verificar que no existe ningún endpoint de edición/borrado de `document_audits` y que el trigger de la Fase 2 bloquea `UPDATE`/`DELETE` directos. Cubierto por `AuditImmutabilityTest` y por E2E con PostgreSQL.
- [x] Confirmar que `audit.metadata` contiene el `comment_text` en `COMMENT`, `REJECTED` y `APPROVED` con comentario, y el `original_filename` en `UPLOAD`/`NEW_VERSION`. Se conservan los alias `comment`/`filename` para no romper la UI actual hasta 5.2.

### 4.2 Contratos API adicionales

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| DELETE | `/api/documents/{id}` | `UPLOADER`, `ADMIN` | Soft delete → 204 |
| GET | `/api/documents/{id}/audit` | autenticado con acceso | Timeline descendente |
| GET | `/api/audit?userId=&actionType=&from=&to=&page=&size=` | `ADMIN` | Auditoría global paginada |

```java
public record AuditEntryResponse(Long id, Long documentId, String documentTitle,
                                 String userName, String userRole, String actionType,
                                 int documentVersion, Map<String,Object> metadata,
                                 Instant occurredAt) {}
```

## 5. Frontend

### 5.1 Estructura de archivos

```
src/app/features/audit/audit-timeline.component.ts|html|scss   (completar)
src/app/features/audit/audit.service.ts
src/app/features/audit/global-audit.component.ts
src/app/features/audit/audit.routes.ts
src/app/shared/components/confirm-dialog.component.ts
src/app/shared/components/error-alert.component.ts
```

### 5.2 Tareas

- [x] `AuditTimelineComponent`: línea de tiempo Material con un entry por registro: icono/color por `actionType`, nombre y rol del usuario, fecha UTC formateada, versión (`v{n}`) y detalle/comentario desde `metadata`. Orden descendente, el más reciente arriba (HU-05 flujo secundario).
- [x] Integrar el timeline como pestaña "Historial" en `DocumentDetailComponent`; debe funcionar también para documentos eliminados (se accede por id aunque ya no aparezcan en el explorador).
- [x] `ConfirmDialogComponent` reutilizable para el borrado lógico con texto "El documento se marcará como eliminado; su historial seguirá disponible".
- [x] Botón "Eliminar" en el detalle solo para estados editables y roles `UPLOADER`/`ADMIN`; tras confirmar, volver al explorador y mostrar snackbar de éxito.
- [x] `GlobalAuditComponent` en `/audit`: tabla paginada con filtros de usuario, tipo de acción y rango de fechas; ruta protegida con `roleGuard(['ROLE_ADMIN'])`, añadir entrada al menú solo para ADMIN.
- [x] Pulido: estados vacíos, mensajes de error del `ProblemDetail`, `trackBy` en listas, indicadores de carga con signals.

## 6. Pruebas

### 6.1 Backend

- [x] Unitarias: `DocumentStateMachine` (todas las transiciones), `AuditEventListener`, `S3StorageService` con mock de `S3Client`, validadores de archivo.
- [x] Integración con Testcontainers (PostgreSQL + LocalStack): login/RBAC, alta de usuario, crear carpeta, upload v1, enviar a revisión, devolver, nueva versión, aprobar, soft delete.
- [x] Verificar que un rollback deja **sin** fila de auditoría (misma transacción) y que el trigger impide modificar auditoría.
- [x] Verificar que tras soft delete el documento no aparece en listados pero `/api/documents/{id}/audit` sigue devolviendo su historial.

### 6.2 Frontend

- [x] Tests de `authGuard`/`roleGuard`, `authInterceptor` (inyección y exclusión de `/login`), `errorInterceptor` (401/403), validadores (password ≥ 8, comentario obligatorio en devolución, extensiones/tamaño).
- [x] E2E: `login ADMIN → crear UPLOADER y APPROVER → login UPLOADER → crear carpeta → subir PDF → enviar a revisión → login APPROVER → devolver con comentario → login UPLOADER → subir v2 → enviar → APPROVER aprueba → ADMIN consulta auditoría global`.

## 7. Documentación y cierre

- [x] README final: arquitectura, Fase 0 (WSL2/Docker/bucket), variables de entorno, arranque backend/frontend, credenciales del ADMIN seed, matriz de roles y comandos de prueba.
- [x] Añadir al README el mapa HU → endpoint → pantalla para facilitar el seguimiento.
- [x] Revisar `AGENT_CONTEXT.md` como checklist: snake_case/plural, auditoría en todas las tablas, DTOs records, RFC 7807, roles exactos, `@PreAuthorize`, eventos de auditoría, standalone/signals/reactive forms, guards e interceptores funcionales, estructura por features.
- [x] Limpiar TODOs, logs de debug y credenciales de ejemplo inseguras.

## 8. Definition of Done

- [x] Todas las acciones de HU-05 generan auditoría: carga, nueva versión, comentario, envío, aprobación, devolución y borrado.
- [x] El timeline por documento y la auditoría global ADMIN muestran usuario, rol, fecha UTC, tipo de acción, versión y detalle, ordenados descendentemente.
- [x] Soft delete conserva el historial consultable y la integridad referencial.
- [x] La tabla `document_audits` es de solo inserción (sin endpoints y con trigger).
- [x] Backend `./mvnw clean verify`, frontend `npm run build && npm test -- --watch=false` y e2e en verde.
- [x] README reproduce el entorno desde cero.

## 9. Riesgos y notas

- Los documentos eliminados no deben aparecer en el explorador ni en la bandeja, pero sí en la auditoría: cuidado con los `JOIN` y los filtros globales Hibernate.
- El `user_role` guardado es un snapshot: si un usuario cambia de rol, las entradas antiguas deben seguir mostrando el rol que tenía al ejecutar la acción.
- La auditoría global puede crecer: paginación e índices en `occurred_at` y `document_id`.
- No convertir la auditoría en modificable "para corregir errores": es una bitácora inalterable por requisito.

### Verificación de riesgos (30-11-2026)

- [x] Soft delete: `AuditFlowIT.softDeleteHidesTheDocumentFromListingsButKeepsItsTimeline` comprueba ausencia en listado de carpeta, 404 en el detalle, ausencia en la bandeja y timeline con `DELETED` + `documentTitle`; no se usan `JOIN` que filten por `deleted_at` en auditoría.
- [x] Snapshot de rol: `AuditServiceTest.timelineKeepsTheRoleSnapshotAndMetadataAliases` verifica que el usuario actual tiene otro rol mientras la entrada conserva `userRole`; el E2E confirma `ROLE_UPLOADER` en `UPLOAD` y `ROLE_APPROVER` en `REJECTED`.
- [x] Crecimiento de la auditoría: V9 indexa `occurred_at`, `user_id` y `action_type`, V6 indexa `(document_id, occurred_at DESC)`, `findAll` acota `size` a 1-100 y la UI conserva los filtros al paginar (regresión añadida en `global-audit.component.spec.ts`).
- [x] Inalterabilidad confirmada: sin endpoints de escritura, trigger V6 + `@Immutable`, `AuditImmutabilityTest` y el IT de rollback/UPDATE/DELETE.

## 10. Cierre de fase (30-11-2026)

| Comprobación | Resultado |
|---|---|
| `.\backend\mvnw.cmd clean verify` (desde `backend/`) | `BUILD SUCCESS`: **98 tests unitarios** (Surefire) y **4 IT** de `AuditFlowIT` (Failsafe) con PostgreSQL 16.16 y LocalStack 4.13.1 vía Testcontainers; Flyway V1-V9 y `ddl-auto: validate` OK. |
| `npm run build` | OK; solo el aviso de presupuesto ya presente (646,35 kB > 500 kB). |
| `npm test -- --watch=false` | **28 specs / 139 tests Vitest** en verde (incluye la regresión de filtros al paginar). |
| `node scripts/e2e-fase4.mjs` contra API real | **29 comprobaciones HTTP en verde**: ADMIN crea UPLOADER/APPROVER, alta, v1, envío, devolución con comentario, v2, reenvío, aprobación, timeline DESC, metadata y auditoría global paginada. |
| Documentación | README con arquitectura, entorno desde cero, variables, credenciales de desarrollo, matriz de roles, mapa HU → endpoint → pantalla, checklist de `AGENT_CONTEXT.md`, DoD y riesgos. |
| Limpieza | Sin TODO/FIXME ni logs de debug en código de aplicación; credenciales de ejemplo limitadas al desarrollo local y documentadas como sobreescribibles. |

> Corrección detectada durante el cierre: `FileProperties.maxSizeBytes()` usaba `102 * 1024` en lugar de `1024 * 1024`; ahora aplica exactamente 20 MB y está cubierto por `FilePropertiesTest` y por el test del componente de carga.

**Estado:** Fase 4 implementada, verificada, documentada y cerrada en **`v0.5.0`**. `feature/HU-05-auditoria-soft-delete` se integró en `main` por PR #2; para completar GitFlow sin reescribir historial público se hizo merge de `main` en `develop` (`--ff-only`), se creó `release/v0.5.0`, se mergeó en `main` y `develop` con `--no-ff` y se etiquetó `v0.5.0` en `main`. Gates de cierre repetidos en el release: 98 tests unitarios + 4 IT, build frontend OK y 28 specs / 139 tests Vitest; 29 comprobaciones E2E previamente verificadas contra API real.
