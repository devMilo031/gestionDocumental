# Recetas de diseño ameno (Angular Material 3)

Índice: 1. Tema cálido · 2. Chip de estado · 3. Estado vacío · 4. Carga/esqueleto · 5. Tarjetas y secciones · 6. Layout responsive · 7. Modo oscuro · 8. Color de acciones de auditoría

## 1. Tema cálido en `styles.scss`

El tema original es `azure` + `blue`, Roboto y densidad 0: correcto, pero frío. **Decisión cerrada (Fase 5):** cyan como primario, naranja como terciario e Inter con Roboto de respaldo:

```scss
@use '@angular/material' as mat;

html {
  height: 100%;
  @include mat.theme((
    color: (
      primary: mat.$cyan-palette,
      tertiary: mat.$orange-palette,  // acento cálido para "En revisión"
      theme-type: light,
    ),
    typography: (plain-family: 'Inter, Roboto, sans-serif', brand-family: 'Inter, Roboto, sans-serif'),
    density: 0,
  ));

  // Esquinas más suaves en todo Material.
  --mat-sys-corner-medium: 12px;
  --mat-sys-corner-large: 16px;
}

body {
  background-color: var(--mat-sys-surface-container-low);
}
```

- Si cambias la fuente, cárgala en `src/index.html` (Google Fonts o local) y comprueba que `npm run build` no falle por presupuestos de tamaño.
- La paleta ya la aprobó el usuario. Para cambiarla de nuevo, vuelve a preguntarle: el color de marca es decisión suya.
- Inter: `<link rel="preconnect" href="https://fonts.googleapis.com">` + `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap` en `src/index.html`.

## 2. Chip de estado (`shared/components/status-chip`)

```ts
import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DocumentStatus } from '../../features/documents/document.model';
// Reutiliza el mapa de etiquetas existente de document.model.ts.

const ICONS: Record<DocumentStatus, string> = {
  DRAFT: 'edit_note',
  IN_REVIEW: 'hourglass_top',
  APPROVED: 'verified',
  CHANGES_REQUESTED: 'rate_review',
};

@Component({
  selector: 'gd-status-chip',
  imports: [MatIconModule],
  template: `
    <span class="chip" [class]="'chip ' + status().toLowerCase()">
      <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>{{ label() }}
    </span>`,
  styleUrl: './status-chip.component.scss',
})
export class StatusChipComponent {
  readonly status = input.required<DocumentStatus>();
  readonly icon = computed(() => ICONS[this.status()]);
  readonly label = computed(() => /* etiqueta del mapa existente */ this.status());
}
```

```scss
.chip {
  display: inline-flex; align-items: center; gap: .25rem;
  padding: .125rem .625rem; border-radius: 999px;
  font: var(--mat-sys-label-medium);
  mat-icon { font-size: 16px; width: 16px; height: 16px; }
}
.draft             { background: var(--mat-sys-surface-container-highest); color: var(--mat-sys-on-surface-variant); }
.in_review         { background: var(--mat-sys-tertiary-container); color: var(--mat-sys-on-tertiary-container); }
.approved          { background: var(--mat-sys-primary-container); color: var(--mat-sys-on-primary-container); }
.changes_requested { background: var(--mat-sys-error-container); color: var(--mat-sys-on-error-container); }
```

Revisa el nombre real del mapa de etiquetas en `document.model.ts` antes de importarlo.

## 3. Estado vacío

```html
@if (!loading() && documents().length === 0) {
  <div class="empty">
    <mat-icon class="empty-icon" aria-hidden="true">folder_open</mat-icon>
    <p class="empty-title">Esta carpeta aún no tiene documentos</p>
    <p class="empty-text">Sube el primero para empezar su flujo de revisión.</p>
    @if (canUpload()) {
      <button mat-flat-button (click)="openUpload()"><mat-icon>upload</mat-icon>Subir documentos</button>
    }
  </div>
}
```

```scss
.empty { display: grid; justify-items: center; gap: .5rem; padding: 3rem 1rem; text-align: center; }
.empty-icon { font-size: 48px; width: 48px; height: 48px; color: var(--mat-sys-outline); }
.empty-title { font: var(--mat-sys-title-medium); margin: 0; }
.empty-text { color: var(--mat-sys-on-surface-variant); margin: 0 0 .5rem; }
```

Iconos sugeridos: carpetas `create_new_folder`, bandeja de aprobación vacía `task_alt` ("¡Todo al día! No hay documentos esperando tu revisión."), auditoría sin resultados `search_off`.

## 4. Carga y esqueletos

```html
<section class="panel">
  @if (loading()) { <mat-progress-bar mode="indeterminate" class="panel-progress" /> }
  ...
</section>
```

```scss
.panel { position: relative; overflow: hidden; }
.panel-progress { position: absolute; inset: 0 0 auto 0; }

.skeleton {
  height: 1rem; border-radius: 4px;
  background: linear-gradient(90deg, var(--mat-sys-surface-container-high) 25%,
              var(--mat-sys-surface-container-highest) 50%, var(--mat-sys-surface-container-high) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}
@keyframes shimmer { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .skeleton { animation: none; } }
```

## 5. Tarjetas y secciones

- Paneles: `background: var(--mat-sys-surface-container)`, `border-radius: var(--mat-sys-corner-large, 16px)`, `padding: 1.25rem 1.5rem`.
- Cabecera de página: título `--mat-sys-headline-small`, subtítulo con `--mat-sys-on-surface-variant`, acción principal a la derecha.
- Filas de documento: hover sutil `background: var(--mat-sys-surface-container-high)` y `transition: background-color 150ms`.

## 6. Layout responsive (main-layout)

```ts
private readonly breakpoints = inject(BreakpointObserver);
readonly isHandset = toSignal(
  this.breakpoints.observe('(max-width: 767px)').pipe(map(r => r.matches)),
  { initialValue: false },
);
```

```html
<mat-sidenav [mode]="isHandset() ? 'over' : 'side'" [opened]="!isHandset()">...</mat-sidenav>
```

```scss
@media (max-width: 767px) {
  .explorer-body { grid-template-columns: 1fr; }
  .app-content { padding: 1rem; }
}
```

En el toolbar, muestra un botón `menu` (con `aria-label="Abrir menú"`) solo cuando `isHandset()`.

## 7. Modo oscuro

Con tokens `--mat-sys-*` basta con `color-scheme: light dark;` en `body` para seguir al sistema. Antes de activarlo, revisa pantallas con colores fijos (busca `#` y `rgb(` en los `.scss` y en los `styles` inline de los `.ts`, como `global-audit.component.ts`).

## 8. Color de acciones de auditoría

```scss
.action-UPLOAD, .action-NEW_VERSION { --action-color: var(--mat-sys-secondary); }
.action-COMMENT        { --action-color: var(--mat-sys-on-surface-variant); }
.action-SENT_TO_REVIEW { --action-color: var(--mat-sys-tertiary); }
.action-APPROVED       { --action-color: var(--mat-sys-primary); }
.action-REJECTED       { --action-color: var(--mat-sys-error); }
.action-DELETED        { --action-color: var(--mat-sys-outline); }
```

Úsalo igual en `audit-timeline` (hoy `--timeline-color`) y `global-audit` (hoy `--action-color`); si se repite, muévelo a `styles.scss` como `.gd-action-*`.
