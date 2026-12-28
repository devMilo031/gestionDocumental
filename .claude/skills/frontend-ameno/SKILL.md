---
name: frontend-ameno
description: Guía para hacer más amena, cálida y clara la interfaz Angular 22 + Material 3 de gestiónDocumental (tema, espaciado, estados vacíos, carga, chips de estado del documento, microcopy en español, accesibilidad y responsive). Úsala siempre que el usuario pida mejorar el diseño, el aspecto, la UX o el estilo del frontend, "hacerlo más bonito/amigable/moderno", rediseñar una pantalla (login, explorador de carpetas, detalle de documento, bandeja de aprobación, auditoría, administración), ajustar colores o tipografía, o cuando vayas a tocar cualquier .scss o plantilla HTML de frontend/src/app, aunque no diga "diseño".
---

# Frontend ameno — gestiónDocumental

El objetivo es que la app se sienta tranquila y amable para personas que pasan el día subiendo, revisando y aprobando documentos: menos "panel técnico gris", más claridad sobre **qué pasa con mi documento y qué puedo hacer ahora**. No se trata de decorar; cada cambio visual debe reducir dudas o fricción.

## Restricciones del proyecto (no negociables)

Vienen de `AGENTS.md` y `docs/AGENT_CONTEXT.md`; romperlas rompe decisiones cerradas:

- Angular 22 standalone + Signals + Reactive Forms + **Angular Material**. **Sin Tailwind**, sin Bootstrap, sin librerías de UI nuevas. Si hace falta algo, se construye con Material + SCSS.
- El tema vive en `frontend/src/styles.scss` con `mat.theme(...)`. Usa siempre los tokens `var(--mat-sys-*)` en lugar de colores hex sueltos, para que modo claro/oscuro y cambios de paleta funcionen solos.
- Conserva `provideAnimationsAsync()` en `app.config.ts`.
- No cambies lógica de negocio por motivos estéticos: los botones habilitados/deshabilitados dependen de `DocumentStateMachine` (backend) y de los `computed` del componente. Ocultar o cambiar la visibilidad de una acción es una decisión funcional: pregunta antes.
- `REVIEWER` es solo etiqueta de UI ("Revisión y Aprobación"); los roles en código son `ROLE_ADMIN`, `ROLE_UPLOADER`, `ROLE_APPROVER`.
- Textos visibles en **español**, tono cercano y concreto (ver Microcopy).
- Los specs Vitest consultan el DOM: si cambias estructura, clases o textos, actualiza los specs afectados en el mismo cambio.

## Flujo de trabajo

1. **Mira antes de tocar.** Lee el `.html`, `.scss` y `.ts` de la pantalla y su `.spec.ts`. Si el backend y el frontend están arriba (`npm start -- --port 4200`), puedes usar la skill `run` o el navegador para ver la pantalla real y tomar captura antes/después.
2. **Diagnostica en voz alta** con la lista de "Qué revisar" (abajo): di al usuario 3-5 problemas concretos y qué propones, priorizando lo que más ayuda a entender el estado del documento.
3. **Empieza por lo global** (tema, tokens, espaciado en `styles.scss`) cuando el cambio afecte a varias pantallas; luego pantalla por pantalla. Cambios pequeños y revisables, una pantalla por commit.
4. **Verifica**: `npm run build` y `npm test -- --watch=false` desde `frontend/`. Anota resultados. Si no puedes ver la UI en el navegador, dilo explícitamente en vez de afirmar que "se ve bien".
5. Commits: `style(frontend): ...` o `feat(frontend): ...` con pie `Refs: HU-XX` si aplica; rama `feature/...` o `chore/...` desde `develop`.

## Qué revisar en cada pantalla

- **Jerarquía**: ¿hay un título claro (`--mat-sys-headline-small`) y una acción principal evidente (un solo `mat-flat-button` por zona; el resto `mat-stroked-button`/`mat-button`)?
- **Estado del documento**: ¿se ve de un vistazo con chip de color + icono, no solo texto?
- **Estados vacíos**: lista sin carpetas, carpeta sin documentos, bandeja de aprobación vacía, auditoría sin resultados. Cada uno necesita icono, frase amable y, si el rol puede, la acción siguiente.
- **Carga**: `mat-progress-bar` en la parte superior de la tarjeta o esqueletos; nunca la pantalla en blanco ni saltos de layout.
- **Errores**: mensaje humano + qué hacer, usando `error-alert` de `shared/components` y los snackbars `.gd-snack-error` / `.gd-snack-info`.
- **Espaciado y densidad**: ritmo de 4/8 px (0.5rem, 1rem, 1.5rem, 2rem). Aire entre secciones, contenedores con radio 12-16 px.
- **Responsive**: el explorador usa grid de 2 columnas; por debajo de ~768 px debe apilarse. El sidenav pasa a `mode="over"` en móvil.
- **Accesibilidad**: contraste AA (los tokens de Material ya lo cumplen si no los mezclas mal), `aria-label` en botones solo-icono, foco visible, el color nunca es la única señal.

## Recetas

Los fragmentos concretos (tema cálido, chips de estado, estado vacío, esqueleto, tarjetas, responsive del layout) están en `references/recetas.md`. Léelo cuando vayas a implementar; adapta, no copies a ciegas.

## Estado del documento: lenguaje visual común

Usa el mismo color e icono en explorador, detalle, bandeja y auditoría, para que la gente aprenda el código una sola vez. Las etiquetas ya existen en `frontend/src/app/features/documents/document.model.ts`; reutilízalas en lugar de duplicar textos.

| Estado | Etiqueta | Icono Material | Tokens |
|---|---|---|---|
| `DRAFT` | Borrador | `edit_note` | `surface-container-highest` / `on-surface-variant` |
| `IN_REVIEW` | En revisión | `hourglass_top` | `tertiary-container` / `on-tertiary-container` |
| `APPROVED` | Aprobado | `verified` | `primary-container` / `on-primary-container` |
| `CHANGES_REQUESTED` | Cambios solicitados | `rate_review` | `error-container` / `on-error-container` |

Si se repite en varias pantallas, extrae un componente `shared/components/status-chip` standalone con `input()` de tipo `DocumentStatus`, y añade su spec.

## Acciones de auditoría: mismo criterio

Iconos ya definidos en `AUDIT_ACTION_ICONS` (`frontend/src/app/features/audit/audit.model.ts`) y etiquetas en `AUDIT_ACTION_LABELS`: reutilízalos. El color es un token alineado con los estados y sustituye a los hex de `audit-timeline.component.scss` y `global-audit.component.ts`. El color nunca va solo: siempre con icono y etiqueta.

| Acción | Icono | Token |
|---|---|---|
| `UPLOAD` | `upload_file` | `--mat-sys-secondary` |
| `NEW_VERSION` | `upgrade` | `--mat-sys-secondary` |
| `COMMENT` | `chat_bubble_outline` | `--mat-sys-on-surface-variant` |
| `SENT_TO_REVIEW` | `send` | `--mat-sys-tertiary` |
| `APPROVED` | `check_circle` | `--mat-sys-primary` |
| `REJECTED` | `undo` | `--mat-sys-error` |
| `DELETED` | `delete` | `--mat-sys-outline` |

## Plan vigente

El rediseño está planificado como **Fase 5** en `docs/phases/FASE-5-estilo-visual.md` (etapas 5.0-5.5, una rama `feature/FASE-5-*` por etapa desde `develop`, PR aprobado manualmente por el usuario, commits con `Refs: FASE-5`). Antes de empezar una etapa, léelo y marca sus casillas `[x]` en la misma rama. Decisiones ya cerradas: paleta cyan + naranja, fuente Inter y modo oscuro al final.

## Verificación visual (checklist)

1. Stack arriba: `docker compose up -d`, `.\backend\mvnw.cmd spring-boot:run` (desde `backend/`) y `npm start -- --port 4200` (desde `frontend/`).
2. Captura **antes** de tocar la pantalla, a 1280 px y a 375 px (Claude in Chrome o la skill `run`).
3. Recorre la pantalla con el rol que la usa: ADMIN (administración, auditoría global), UPLOADER (explorador, detalle) y APPROVER (bandeja).
4. Comprueba los estados de carga, vacío y error, no solo el caso feliz.
5. Captura **después** con los mismos anchos; en la etapa de modo oscuro, también con el sistema en oscuro.
6. `grep` de `#[0-9a-fA-F]{3,6}|rgb\(|!important|\.mat-mdc-` en `frontend/src/app` (fuera de specs): no debe aparecer nada nuevo.
7. Si no pudiste abrir el navegador, dilo en el PR en lugar de afirmar que "se ve bien".

## Microcopy

La interfaz habla con la persona, no con el sistema.

- Botones con verbo + objeto: "Subir documentos", "Enviar a revisión", "Pedir cambios", no "Aceptar"/"Submit".
- Estados vacíos que orientan: "Esta carpeta aún no tiene documentos. Sube el primero para empezar." mejor que "No hay datos".
- Confirmaciones que explican la consecuencia: "El documento dejará de verse en la carpeta. El historial de auditoría se conserva." (el borrado es lógico).
- Errores sin jerga: "Alguien modificó este documento mientras lo veías. Recarga para ver la versión actual." para el 409 `DOCUMENT_CONFLICT`, en lugar de mostrar el código.
- Fechas relativas en listas ("hace 2 horas") con la fecha completa en `matTooltip`.

## Qué evitar

- Gradientes llamativos, sombras fuertes, animaciones largas (>250 ms) o en bucle: cansan en una herramienta de uso diario.
- Colores hex fuera del tema, `!important`, o sobrescribir clases internas `.mdc-*`/`.mat-mdc-*`; usa los tokens de override (`--mdc-*`, `--mat-*`) o los mixins `mat.*-overrides`.
- Rediseñar varias pantallas en un solo commit gigante: el usuario no podrá revisarlo.
