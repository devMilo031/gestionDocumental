import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

/** Destino del roleGuard cuando el usuario autenticado no tiene el rol requerido. */
@Component({
  selector: 'app-forbidden',
  imports: [RouterLink, MatButtonModule],
  template: `
    <section class="forbidden">
      <h1>Acceso denegado</h1>
      <p>No tienes permisos para acceder a esta sección.</p>
      <a mat-raised-button routerLink="/">Volver al inicio</a>
    </section>
  `,
  styles: `
    .forbidden {
      padding: 2rem;
      text-align: center;
    }
  `,
})
export class ForbiddenComponent {}
