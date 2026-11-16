import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { User } from '../models/user.model';
import { AuthResponse } from '../models/auth-response.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  readonly currentUser = signal<User | null>(this.loadUserFromStorage());
  readonly token = signal<string | null>(localStorage.getItem('postit_token'));
  readonly isAuthenticated = computed(() => !!this.token() && !!this.currentUser());

  private loadUserFromStorage(): User | null {
    const raw = localStorage.getItem('postit_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  register(formData: FormData): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, formData).pipe(
      tap((res) => {
        if (res.accessToken && res.user) {
          this.setSession(res.user, res.accessToken);
        }
      }),
    );
  }

  login(credentials: { login: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, credentials).pipe(
      tap((res) => {
        if (res.accessToken && res.user) {
          this.setSession(res.user, res.accessToken);
        }
      }),
    );
  }

  authorize(): Observable<{ valid: boolean; user: User }> {
    return this.http.post<{ valid: boolean; user: User }>(`${this.apiUrl}/auth/authorize`, {}).pipe(
      tap((res) => {
        if (res.user) {
          this.currentUser.set(res.user);
          localStorage.setItem('postit_user', JSON.stringify(res.user));
        }
      }),
    );
  }

  refresh(): Observable<{ accessToken: string }> {
    return this.http.post<{ accessToken: string }>(`${this.apiUrl}/auth/refresh`, {}).pipe(
      tap((res) => {
        if (res.accessToken) {
          this.token.set(res.accessToken);
          localStorage.setItem('postit_token', res.accessToken);
        }
      }),
    );
  }

  setSession(user: User, token: string): void {
    this.currentUser.set(user);
    this.token.set(token);
    localStorage.setItem('postit_user', JSON.stringify(user));
    localStorage.setItem('postit_token', token);
  }

  logout(): void {
    this.currentUser.set(null);
    this.token.set(null);
    localStorage.removeItem('postit_user');
    localStorage.removeItem('postit_token');
    this.router.navigate(['/login']);
  }

  getAvatarUrl(user: User | null): string | null {
    if (!user || !user.avatarUrl) return null;
    if (user.avatarUrl.startsWith('http')) return user.avatarUrl;
    return `${this.apiUrl}${user.avatarUrl}`;
  }

  getInitials(user: User | null): string {
    if (!user) return 'P';
    const first = user.firstName ? user.firstName.charAt(0).toUpperCase() : '';
    const last = user.lastName ? user.lastName.charAt(0).toUpperCase() : '';
    return `${first}${last}` || (user.username ? user.username.charAt(0).toUpperCase() : 'P');
  }
}
