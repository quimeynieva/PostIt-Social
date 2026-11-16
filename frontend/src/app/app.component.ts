import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { ModalComponent } from './shared/components/modal/modal.component';
import { AuthService } from './core/services/auth.service';
import { SessionService } from './core/services/session.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, ModalComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);
  readonly sessionService = inject(SessionService);

  readonly currentUrl = signal<string>(this.router.url);

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
      });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.sessionService.startTimer();
    }
  }

  showNavbar(): boolean {
    const url = this.currentUrl();
    const isAuthRoute =
      url === '/login' ||
      url.startsWith('/login') ||
      url === '/register' ||
      url.startsWith('/register') ||
      url === '/loading' ||
      url.startsWith('/loading');

    return !isAuthRoute && this.authService.isAuthenticated();
  }
}
