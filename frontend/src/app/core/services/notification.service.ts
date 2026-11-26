import { Injectable, inject, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/** Publica los mensajes de error de la API de forma global (interceptor 403/resto). */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  readonly lastMessage = signal<string | null>(null);

  error(message: string): void {
    this.show(message, ['gd-snack-error']);
  }

  info(message: string): void {
    this.show(message, ['gd-snack-info']);
  }

  private show(message: string, panelClass: string[]): void {
    this.lastMessage.set(message);
    this.snackBar.open(message, 'Cerrar', {
      duration: 6000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass,
    });
  }
}
