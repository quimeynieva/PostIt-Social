import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SessionService } from '../../../core/services/session.service';

@Component({
  selector: 'app-loading',
  standalone: true,
  template: `
    <main class="loading-screen">
      <div class="loading-content">
        <h1 class="brand-title">PostIt</h1>

        <div class="concentric-pulse" aria-hidden="true">
          <div class="pulse-core"></div>
        </div>

        <p class="status-main">Preparando tu tablero...</p>
        <p class="status-sub">Estamos verificando tu sesión.</p>
      </div>

      <footer class="loading-footer">
        <span>POSTIT · TP2 DE PROGRAMACIÓN</span>
      </footer>
    </main>
  `,
  styleUrls: ['./loading.component.css'],
})
export class LoadingComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const token = localStorage.getItem('postit_token');
    if (!token) {
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 700);
      return;
    }

    this.authService.authorize().subscribe({
      next: () => {
        this.sessionService.startTimer();
        setTimeout(() => {
          this.router.navigate(['/posts']);
        }, 600);
      },
      error: () => {
        this.sessionService.stopTimer();
        this.authService.logout();
      },
    });
  }
}
