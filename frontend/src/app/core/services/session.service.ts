import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class SessionService {
  private readonly authService = inject(AuthService);

  readonly showWarningModal = signal<boolean>(false);
  readonly isRefreshing = signal<boolean>(false);

  private timerId: any = null;
  // 10 minutos exactos en milisegundos (quedando 5 minutos de vigencia del token de 15m)
  private readonly TEN_MINUTES_MS = 10 * 60 * 1000;

  startTimer(): void {
    this.stopTimer();
    this.showWarningModal.set(false);

    // Solo iniciar el temporizador si el usuario está autenticado
    if (!this.authService.isAuthenticated()) return;

    this.timerId = setTimeout(() => {
      if (this.authService.isAuthenticated()) {
        this.showWarningModal.set(true);
      }
    }, this.TEN_MINUTES_MS);
  }

  stopTimer(): void {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.showWarningModal.set(false);
  }

  extendSession(): void {
    this.isRefreshing.set(true);
    this.authService.refresh().subscribe({
      next: () => {
        this.isRefreshing.set(false);
        this.showWarningModal.set(false);
        // Reiniciar el contador de 10 minutos tras refresco exitoso
        this.startTimer();
      },
      error: (err) => {
        this.isRefreshing.set(false);
        this.showWarningModal.set(false);
        console.error('Error al extender la sesión:', err);
        this.authService.logout();
      },
    });
  }

  dismissWarning(): void {
    this.showWarningModal.set(false);
  }
}
