# FASE 5 — Estilo visual del frontend

## 1. Objetivo

Hacer la interfaz más amena, clara y consistente para quienes suben, revisan y aprueban documentos a diario, aplicando la skill `.claude/skills/frontend-ameno`. Cada cambio visual debe reducir dudas o fricción: qué pasa con mi documento y qué puedo hacer ahora. La fase **no cambia lógica de negocio**, contratos API ni visibilidad de acciones.

## 2. Alcance

- Solo frontend (`frontend/src`). Sin migraciones, sin cambios de backend, sin HU nueva.
- Transversal a las pantallas de HU-01 (login), HU-02 (menú por rol), HU-03/HU-04 (detalle y bandeja), HU-05 (auditoría), HU-06 (explorador) y HU-07 (administración).
- Commits con pie `Refs: FASE-5`.

## 3. Prerrequisitos

- `v0.5.1` publicada: Fase 4 cerrada y correcciones aplicadas.
- Línea base de gates: backend 98 tests + 4 IT; frontend `npm run build` OK y 28 specs / 143 tests Vitest.

## 4. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Paleta | `mat.$cyan-palette` (primario) + `mat.$orange-palette` (terciario: "En revisión") |
| Tipografía | Inter (400/500/600) cargada en `src/index.html`, con Roboto como respaldo |
| Forma | `--mat-sys-corner-medium: 12px`, `--mat-sys-corner-large: 16px`; fondo `surface-container-low` |
| Modo oscuro | Sigue al sistema operativo (`color-scheme: light dark`), última etapa |
| Librerías | Solo Angular Material + SCSS. Sin Tailwind, Bootstrap ni librerías de UI nuevas |
| Colores | Solo tokens `var(--mat-sys-*)`. Prohibidos hex sueltos, `!important` y sobrescribir `.mdc-*`/`.mat-mdc-*` |
| Funcionalidad | No se oculta ni se cambia la visibilidad de ninguna acción; habilitado/deshabilitado sigue dependiendo de `DocumentStateMachine` y de los `computed` |

## 5. Etapas

Cada etapa es una rama de GitFlow desde `develop`, con su PR hacia `develop`, y marca aquí sus casillas dentro de la propia rama.

### 5.0 Documentación y skill — `docs/fase-5-estilo-visual`

- [x] Crear este documento y enlazarlo desde `docs/PLAN_IMPLEMENTACION.md`.
- [x] Ampliar la skill `frontend-ameno`: tabla de acciones de auditoría, checklist de verificación visual y paleta/fuente cerradas.
- [x] Versionar `.claude/skills/` e ignorar `.claude/settings.local.json`.

### 5.1 Tema base — `feature/FASE-5-tema-base`

- [x] `styles.scss`: `mat.theme` con cyan + naranja + Inter, esquinas 12/16 px, fondo `surface-container-low`.
- [x] Utilidades globales `.gd-page-header`, `.gd-panel` y `.gd-empty` (recetas 3 y 5 de la skill).
- [x] `index.html`: cargar Inter.
- [x] Revisar los presupuestos de `angular.json`. El aviso previo es de 646 kB > 500 kB: no debe crecer de forma notable.

> Resultado 5.1: `npm run build` OK con un bundle inicial de 647,82 kB, apenas +1,5 kB sobre los 646,35 kB de la línea base (el aviso de presupuesto ya existía), y `npm test -- --watch=false` con 28 specs / 143 tests en verde. El CSS generado expone `--mat-sys-body-medium-font: Inter, Roboto, sans-serif`, primario `#006a6a` y terciario `#964900` en modo claro. La familia se pasa con `string.unquote(...)`: con un string entre comillas Sass emitiría una sola familia llamada "Inter, Roboto, sans-serif".

### 5.2 Componentes compartidos — `feature/FASE-5-componentes-compartidos`

- [x] `shared/components/status-chip.component.ts` + spec: `input.required<DocumentStatus>()`, etiqueta desde `DOCUMENT_STATUS_LABELS` (`features/documents/document.model.ts`), icono y tokens según §6.1.
- [x] `shared/components/empty-state.component.ts` + spec: `input()`s `icon`, `title`, `text` y un slot `<ng-content>` para la acción.
- [x] Color de las acciones de auditoría con tokens según §6.2, reutilizando `AUDIT_ACTION_ICONS` de `features/audit/audit.model.ts`.
- [x] Sustituir `<mat-chip [class]="'status-' …">` y borrar los `.status-*` duplicados en `folder-explorer`, `document-detail` y `review-queue`.

> Resultado 5.2:
> - Selectores `app-status-chip` y `app-empty-state`, con el prefijo `app-` que ya usa el proyecto (`app-error-alert`).
> - Los colores de auditoría viven en `styles.scss` como clases globales `.gd-action-*`, que fijan `--gd-action-color`. Las leen `audit-timeline` y `global-audit`, y ya no queda ningún hex en `frontend/src/app`.
> - `MatChipsModule` y los métodos `statusLabel` sin uso se retiraron del explorador y la bandeja. El detalle conserva `statusLabel` para el subtítulo.
> - Gates: `npm run build` OK (bundle inicial 648,02 kB) y `npm test -- --watch=false` con **30 specs / 150 tests** (+2 specs, +7 tests).
> - Revisión visual con ADMIN: chips "Borrador"/"Aprobado" con icono en el explorador; en la auditoría global, iconos con los tokens del tema (`APPROVED` primario `#006a6a`, `SENT_TO_REVIEW` terciario `#964900`, `REJECTED` error `#ba1a1a`).
> - Pendiente para la 5.4: el árbol del explorador muestra cada nodo como un botón con borde, que no estaba en el alcance de la 5.2.

### 5.3 Layout responsive — `feature/FASE-5-layout-responsive`

- [x] `core/layout/main-layout.component.*`: `BreakpointObserver` + `toSignal` → `isHandset()` (`max-width: 767px`).
- [x] Sidenav `mode="over"` en móvil y `side` en escritorio; botón `menu` con `aria-label` que cambia entre "Abrir menú" y "Cerrar menú"; cerrar al navegar.
- [x] Explorador de carpetas en una columna por debajo de 768 px; padding de contenido de 1rem en móvil.

> Resultado 5.3:
> - **Botón de menú siempre visible.** En escritorio ya plegaba el menú y quitarlo sería un cambio funcional. Añade `aria-expanded` y `aria-controls`.
> - **Menú lateral.**
>   - En móvil empieza cerrado, se superpone con fondo oscurecido y se cierra al elegir una sección (`onNavigate`).
>   - Los ítems usan `matListItemIcon`/`matListItemTitle`, para que el icono y el texto queden separados.
> - **Barra superior.** En móvil se oculta el nombre del usuario y el título se recorta con puntos suspensivos.
> - **Alto.** El layout pasa a flex con `100dvh`, en lugar de `calc(100vh - 64px)`, que fallaba con la barra de 56 px.
> - **Explorador.**
>   - Ya se apilaba por debajo de 800 px.
>   - Se corrigió un desbordamiento horizontal en móvil (contenido de 392 px en un viewport de 360) causado por nombres largos, con `minmax(0, 1fr)` y `min-width: 0` en los paneles.
>   - La cabecera hace salto de línea.
> - **Gates.** `npm run build` OK (bundle inicial 649,66 kB) y `npm test -- --watch=false` con **30 specs / 152 tests**, incluidos 2 tests nuevos de `isHandset`/`onNavigate`.
> - **Revisión visual con ADMIN.**
>   - Escritorio (1920 px): menú fijo.
>   - Móvil (375 px, simulado con un iframe porque la ventana de Chrome estaba maximizada): menú `over` cerrado, apertura con fondo oscurecido, cierre al navegar a Auditoría y sin scroll horizontal.

### 5.4 Pantallas — `feature/FASE-5-pantallas` (un commit por pantalla)

Patrón común: cabecera de página (título `headline-small`, subtítulo `on-surface-variant`, acción principal a la derecha), un único `mat-flat-button` por zona, `mat-progress-bar` en la parte superior del panel mientras carga y estado vacío con `empty-state`.

- [x] **Login** (`features/auth/login`): tarjeta centrada, título y subtítulo, error humano para credenciales inválidas o usuario inactivo.
- [x] **Explorador** (`features/folders`): vacíos "Aún no hay carpetas" (`create_new_folder`) y "Esta carpeta aún no tiene documentos. Sube el primero para empezar." (`folder_open`), hover en las filas y fechas relativas con la fecha completa en `matTooltip`.
- [x] **Detalle** (`features/documents`): secciones en paneles; 409 `DOCUMENT_CONFLICT` → "Alguien modificó este documento mientras lo veías. Recarga para ver la versión actual."; confirmación de borrado → "El documento dejará de verse en la carpeta. El historial de auditoría se conserva."
- [x] **Bandeja de aprobación** (`features/approvals`): vacío `task_alt` → "¡Todo al día! No hay documentos esperando tu revisión."
- [x] **Auditoría** (`audit-timeline`, `global-audit`): colores con tokens (§6.2), vacío `search_off` → "No hay registros que coincidan con los filtros." y estilos inline de `global-audit.component.ts` movidos a `.scss`.
- [x] **Administración** (`features/admin/user-list.component.ts`): mismo patrón; estilos inline movidos a `.scss`.

> Resultado 5.4, login:
> - Tarjeta `.gd-panel` con borde, icono, título `h1` y subtítulo; barra de progreso superior mientras se envía. El botón pasa de "Ingresar" a "Iniciar sesión".
> - Mensajes según el `code` del backend: credenciales incorrectas (genérico, sin revelar si el correo existe), cuenta deshabilitada, cuenta bloqueada y servidor no disponible (estado 0 o 5xx).
> - `app-error-alert`: el icono ya no se encoge con mensajes largos (afecta también a detalle y auditoría).
> - Gates: `npm run build` OK (bundle inicial 649,68 kB) y `npm test -- --watch=false` con **30 specs / 155 tests**.
> - Revisión visual a 1568 px y 375 px (iframe) con un stub local de la API: carga, validación, los cuatro errores y sin scroll horizontal. Repetida en escritorio con el backend real: validación, credenciales incorrectas, cuenta deshabilitada, bloqueo tras 5 intentos y acceso de ADMIN con `returnUrl=/folders`.

> Resultado 5.4, explorador:
> - Árbol con botones propios sin borde, carpeta activa con `folder_open` y `aria-current`; los nombres largos saltan de línea en lugar de cortarse. Por debajo de 800 px el árbol tiene altura máxima y scroll propio.
> - Barras de progreso en ambos paneles y vacíos con `app-empty-state`. Un fallo de carga ya no se muestra como carpeta vacía.
> - Filas con icono, hover y fecha relativa (`shared/pipes/relative-time.pipe.ts`, reutilizable en las demás pantallas) con la fecha completa en `matTooltip`.
> - Carga de archivos: usa `app-error-alert` y distingue "1 archivo seleccionado" de "N archivos seleccionados".
> - Gates: `npm run build` OK (bundle inicial 629,21 kB) y `npm test -- --watch=false` con **31 specs / 167 tests**.
> - Revisión visual con ADMIN y backend real a 1568 px y 375 px (iframe): raíz, carpeta con documentos, carpeta vacía y sin scroll horizontal. Sin subir archivos ni recorrer con UPLOADER.

> Resultado 5.4, detalle:
> - Chip de estado y fecha relativa bajo el título, un aviso que dice qué se puede hacer en cada estado y paneles `.gd-panel` en Información y Versiones. El panel de Historial se rediseña con la auditoría.
> - Un solo botón principal: "Subir nueva versión" cuando se pidieron cambios y "Enviar a revisión" en borrador. La visibilidad de las acciones no cambia.
> - Al recargar tras una acción, el documento sigue visible con una barra de progreso.
> - 409 `DOCUMENT_CONFLICT`: `core/utils/problem-message.ts` da el texto del plan (también en el snackbar del interceptor) y el detalle añade "Recargar documento".
> - Confirmación destructiva con los tokens de error: `color="warn"` no tiene efecto en Material 3.
> - Fechas `dd/MM/yyyy HH:mm` y tamaños en KB/MB en lugar del formato inglés y los bytes.
> - Gates: `npm run build` OK (bundle inicial 625,54 kB) y `npm test -- --watch=false` con **32 specs / 172 tests**.
> - Revisión visual con ADMIN y backend real: borrador y confirmación de borrado (cancelada) a 1568 px, aprobado a 375 px. "Cambios solicitados" y el conflicto se simularon en la página.

> Resultado 5.4, bandeja de aprobación:
> - La tabla pasa a filas como las del explorador, con "Revisar" siempre visible en móvil. Los estilos de fila se movieron a `styles.scss` (`.gd-doc-*`) y los usan ambas pantallas.
> - Vacío "¡Todo al día!", barra de progreso y filas visibles mientras se recarga. Un fallo de carga ya no se muestra como bandeja vacía.
> - Dictamen: explica cuándo hace falta comentario, muestra el motivo obligatorio en el propio campo y una barra mientras guarda.
> - Menú lateral más ancho para que "Revisión y Aprobación" no se corte.
> - Gates: `npm run build` OK (bundle inicial 626,20 kB) y `npm test -- --watch=false` con **32 specs / 173 tests**.
> - Revisión visual a 1568 px y 375 px (iframe) con una API simulada, sin el backend real ni un usuario APPROVER.

> Resultado 5.4, auditoría:
> - Auditoría global: filtros y resultados en paneles, plantilla y estilos en `global-audit.component.{html,scss}`, y solo se desplaza la tabla (el paginador queda a la vista).
> - Paginador en español con `shared/components/paginator-intl-es.ts`, que se añade a `providers` del componente.
> - Vacío `search_off` cuando hay filtros y "Aún no hay registros" cuando no los hay. Un error ya no deja una tabla vacía.
> - Trazabilidad: `/audit/:id` tiene cabecera con `h1` y la pestaña Historial del detalle usa el mismo panel con `h2`. Las fechas siguen exactas y en UTC, por ser un registro de auditoría.
> - Gates: `npm run build` OK (bundle inicial 626,20 kB) y `npm test -- --watch=false` con **32 specs / 174 tests**.
> - Revisión visual con ADMIN y backend real a 1568 px y 375 px (iframe): 96 registros, filtro sin resultados, trazabilidad e Historial, sin scroll horizontal de página.

> Resultado 5.4, administración:
> - Usuarios en un panel con subtítulo, barra de carga, vacío y paginador en español (10 por página). Plantilla y estilos en `user-list.component.{html,scss}`.
> - Estado con icono y texto; los botones y el interruptor de cada fila tienen nombre accesible y tooltip. Un fallo de carga ya no se muestra como lista vacía.
> - Diálogos: "Crear usuario", "Cambiar rol" y "Guardar cambios". Espacio global en los campos de todos los diálogos para que no se corte la primera etiqueta.
> - Gates: `npm run build` OK (bundle inicial 626 kB) y `npm test -- --watch=false` con **32 specs / 176 tests**.
> - Revisión visual con ADMIN y backend real a 1568 px y 375 px (iframe): 31 usuarios, orden por estado y validación del alta, sin crear ni modificar cuentas.

### 5.5 Modo oscuro — `feature/FASE-5-modo-oscuro`

- [x] `color-scheme: light dark` en `body` (`styles.scss`).
- [x] Barrido para que no quede ningún `#hex`, `rgb(` ni `!important` en `frontend/src` (salvo specs).
- [x] Revisar el contraste AA en todas las pantallas y en los snackbars `.gd-snack-error` / `.gd-snack-info`.

> Resultado 5.5:
> - `color-scheme: light dark` en `body` y `<meta name="color-scheme">` en `index.html`, para que el navegador use el modo del sistema desde el primer momento.
> - Snackbars: usaban `--mdc-snackbar-*`, que no existe en Material 22, y por eso nunca tomaban color. Ahora usan `--mat-snack-bar-*`, incluido el botón "Cerrar".
> - Diálogos sobre `surface-container-high`: con el color por defecto se confundían con el fondo en modo oscuro.
> - Barrido sin `#hex`, `rgb(` ni `!important` en `frontend/src` (salvo specs).
> - Contraste AA calculado sobre el CSS compilado: 56 pares de tokens en claro y oscuro, todos por encima de 4,5:1 en texto y 3:1 en iconos.
> - Gates: `npm run build` OK (bundle inicial 626,46 kB) y `npm test -- --watch=false` con **32 specs / 176 tests**.
> - Revisión visual con ADMIN y backend real, con el sistema en oscuro: login, explorador, detalle, auditoría, trazabilidad, usuarios, diálogo de alta y snackbar de error a 1568 px; explorador, detalle, auditoría y usuarios a 375 px (iframe). En claro (forzado en la página), explorador y diálogo.
> - Recorrido con UPLOADER y APPROVER reales (oscuro, 1568 px): carga, envío, devolución (sin motivo se impide), nueva versión, reenvío y aprobación, con bandeja, snackbar de información, versiones e historial correctos.
> - Segundo recorrido, ya con la 5.5 en `develop`: descargas (contenido idéntico al original), borrado con confirmación y snackbar, barra de carga oculta al terminar y, a 375 px, bandeja, dictamen y aprobación con APPROVER.
> - El recorrido descubrió que la barra de progreso de la carga quedaba llena al terminar; ahora se oculta.

## 6. Lenguaje visual común

### 6.1 Estados del documento

Mismo chip en explorador, detalle, bandeja y auditoría.

| Estado | Etiqueta | Icono | Fondo / texto |
|---|---|---|---|
| `DRAFT` | Borrador | `edit_note` | `surface-container-highest` / `on-surface-variant` |
| `IN_REVIEW` | En revisión | `hourglass_top` | `tertiary-container` / `on-tertiary-container` |
| `APPROVED` | Aprobado | `verified` | `primary-container` / `on-primary-container` |
| `CHANGES_REQUESTED` | Cambios solicitados | `rate_review` | `error-container` / `on-error-container` |

### 6.2 Acciones de auditoría

Los iconos son los de `AUDIT_ACTION_ICONS`, y los colores, tokens alineados con §6.1. El icono y la etiqueta siempre acompañan al color: el color nunca es la única señal.

| Acción | Icono | Token de color (sustituye a) |
|---|---|---|
| `UPLOAD` | `upload_file` | `--mat-sys-secondary` (`#1565c0`) |
| `NEW_VERSION` | `upgrade` | `--mat-sys-secondary` (`#6a1b9a`) |
| `COMMENT` | `chat_bubble_outline` | `--mat-sys-on-surface-variant` (`#00838f`) |
| `SENT_TO_REVIEW` | `send` | `--mat-sys-tertiary` (`#ef6c00`) |
| `APPROVED` | `check_circle` | `--mat-sys-primary` (`#2e7d32`) |
| `REJECTED` | `undo` | `--mat-sys-error` (`#c62828`) |
| `DELETED` | `delete` | `--mat-sys-outline` (`#424242`) |

## 7. GitFlow y gates

1. `git switch develop`, `git pull --ff-only origin develop` y `git switch -c <rama>`.
2. Commits Conventional Commits (`style(frontend)`, `feat(frontend)`, `docs`) con `Refs: FASE-5`. Ningún commit que no compile.
3. Gates antes del PR: `npm run build` y `npm test -- --watch=false` desde `frontend/` (backend `mvnw clean verify` solo si se toca). Si cambian estructura, clases o textos, se actualizan los specs en el mismo commit.
4. Push de la rama y PR con **base `develop`**. La revisión y la aprobación son **manuales**, del responsable del proyecto. Merge `--no-ff`, nunca squash; borrar la rama después.
5. Cierre: `release/v0.6.0` desde `develop` → merge `--no-ff` en `main` con tag anotado `v0.6.0` → merge en `develop` → `git push origin main develop --tags`. Los bugs posteriores al tag van en `hotfix/v0.6.1-<slug>`.

## 8. Criterios de aceptación y verificación visual

- [x] El estado del documento se reconoce por chip, icono y etiqueta en las cuatro pantallas donde aparece.
- [x] Cada lista tiene estado vacío con icono, frase amable y acción siguiente si el rol puede.
- [x] Ninguna pantalla queda en blanco mientras carga.
- [x] Usable a 375 px: el menú se abre en modo `over` y el explorador se apila.
- [x] Tema claro y oscuro legibles (AA), sin colores fuera del tema.
- [x] Recorrido en el navegador (`docker compose up -d`, `spring-boot:run`, `npm start -- --port 4200`) con ADMIN, UPLOADER y APPROVER, con capturas antes/después a 1280 y 375 px. Si no se puede ver la UI, se deja dicho en el PR.
- [x] Gates en verde y número de tests ≥ línea base (28 specs / 143 tests), sumando los specs nuevos.

> Cierre de la fase (28-12-2026), en `release/v0.6.0`:
> - Gates: backend `mvnw clean verify` con **98 tests unitarios + 4 IT**; frontend `npm run build` OK (bundle inicial 626,46 kB) y **32 specs / 176 tests**.
> - Los anchos revisados fueron 1568 y 375 px, no 1280. En claro, el modo oscuro solo se contrastó en el explorador y un diálogo; las demás pantallas se vieron en claro durante la 5.4 y su contraste se comprobó por cálculo.

## 9. Riesgos y notas

- Los specs Vitest consultan el DOM: el cambio de `mat-chip` a `app-status-chip` y los textos nuevos rompen selectores. Se actualizan en el mismo commit.
- Cargar Inter desde Google Fonts añade una dependencia de red; si falla, Roboto actúa de respaldo.
- Los tokens M3 no incluyen un "verde éxito": `APPROVED` usa `primary` (cyan) y se distingue por el icono `verified`/`check_circle`.
- Ocultar acciones "para limpiar" la UI es una decisión funcional fuera de esta fase.
