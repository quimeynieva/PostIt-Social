import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SessionService } from '../../../core/services/session.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly sessionService = inject(SessionService);

  readonly showPassword = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isLoading = signal<boolean>(false);

  readonly loginForm = this.fb.group({
    login: ['', [Validators.required]],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/),
      ],
    ],
  });

  togglePassword(): void {
    this.showPassword.update((val) => !val);
  }

  fillQuickLogin(role: 'admin' | 'usuario'): void {
    if (role === 'admin') {
      this.loginForm.patchValue({
        login: 'admin@postit.com',
        password: 'Admin1234',
      });
    } else {
      this.loginForm.patchValue({
        login: 'usuario@postit.com',
        password: 'Usuario1234',
      });
    }
    this.errorMessage.set(null);
  }

  onSubmit(): void {
    const { login, password } = this.loginForm.value;
    const allEmpty = !login?.trim() && !password?.trim();

    if (allEmpty) {
      this.errorMessage.set('Por favor, completa todos los campos para continuar.');
      this.loginForm.markAllAsTouched();
      return;
    }

    if (this.loginForm.invalid) {
      this.errorMessage.set('Por favor, revisa los datos ingresados en el formulario.');
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService
      .login({
        login: login?.trim() || '',
        password: password || '',
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.sessionService.startTimer();
          this.router.navigate(['/posts']);
        },
        error: (err) => {
          this.isLoading.set(false);
          const serverMsg = err.error?.message;
          if (typeof serverMsg === 'string') {
            this.errorMessage.set(serverMsg);
          } else if (Array.isArray(serverMsg)) {
            this.errorMessage.set(serverMsg.join(', '));
          } else {
            this.errorMessage.set('Credenciales incorrectas o problema de conexión.');
          }
        },
      });
  }
}
