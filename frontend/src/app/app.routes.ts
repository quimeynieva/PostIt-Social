import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  // La ruta raíz redirige de inmediato a /login
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(
        (m) => m.LoginComponent,
      ),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then(
        (m) => m.RegisterComponent,
      ),
  },
  {
    path: 'loading',
    loadComponent: () =>
      import('./features/auth/loading/loading.component').then(
        (m) => m.LoadingComponent,
      ),
  },
  // Publicaciones y Muro
  {
    path: 'posts',
    loadComponent: () =>
      import('./features/posts/posts.component').then((m) => m.PostsComponent),
    canActivate: [authGuard],
  },
  {
    path: 'posts/:id',
    loadComponent: () =>
      import('./features/posts/post-detail/post-detail.component').then(
        (m) => m.PostDetailComponent,
      ),
    canActivate: [authGuard],
  },
  // Perfil del usuario
  {
    path: 'profile',
    loadComponent: () =>
      import('./features/profile/profile.component').then(
        (m) => m.ProfileComponent,
      ),
    canActivate: [authGuard],
  },
  // Panel de administración (Sprint 4)
  {
    path: 'dashboard',
    redirectTo: 'dashboard/usuarios',
    pathMatch: 'full',
  },
  {
    path: 'dashboard/usuarios',
    loadComponent: () =>
      import('./features/admin/users/admin-users.component').then(
        (m) => m.AdminUsersComponent,
      ),
    canActivate: [authGuard, adminGuard],
  },
  {
    path: 'dashboard/estadisticas',
    loadComponent: () =>
      import('./features/admin/stats/admin-stats.component').then(
        (m) => m.AdminStatsComponent,
      ),
    canActivate: [authGuard, adminGuard],
  },
  { path: '**', redirectTo: 'login' },
];
