import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { RoleFormatPipe } from '../../../shared/pipes/role-format.pipe';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { RoleBadgeStyleDirective } from '../../../shared/directives/role-badge-style.directive';
import { StickyNoteTiltDirective } from '../../../shared/directives/sticky-note-tilt.directive';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ModalComponent,
    RoleFormatPipe,
    RelativeTimePipe,
    RoleBadgeStyleDirective,
    StickyNoteTiltDirective,
  ],
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.css'],
})
export class AdminUsersComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminService = inject(AdminService);
  readonly authService = inject(AuthService);

  readonly users = signal<User[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly avatarFile = signal<File | null>(null);
  readonly avatarPreview = signal<string | null>(null);

  // Modal para habilitar/deshabilitar usuario
  readonly showToggleModal = signal<boolean>(false);
  readonly selectedUser = signal<User | null>(null);

  readonly userForm = this.fb.group({
    firstName: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.pattern(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/),
      ],
    ],
    lastName: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.pattern(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/),
      ],
    ],
    email: ['', [Validators.required, Validators.email]],
    username: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.pattern(/^[a-zA-Z0-9_.-]+$/),
      ],
    ],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/),
      ],
    ],
    birthdate: ['', [Validators.required]],
    bio: [''],
    role: ['usuario', [Validators.required]],
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.adminService.getUsers().subscribe({
      next: (list) => {
        this.users.set(list);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error al cargar usuarios:', err);
        this.isLoading.set(false);
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      if (!file.type.match(/image\/(jpeg|jpg|png|webp|gif)/)) {
        this.errorMessage.set('Solo se permiten imágenes (JPG, PNG, WEBP o GIF).');
        return;
      }
      this.avatarFile.set(file);
      const reader = new FileReader();
      reader.onload = () => {
        this.avatarPreview.set(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  removeAvatar(): void {
    this.avatarFile.set(null);
    this.avatarPreview.set(null);
  }

  onSubmit(): void {
    if (this.userForm.invalid) {
      this.errorMessage.set('Por favor, completa correctamente todos los campos obligatorios.');
      this.userForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const values = this.userForm.value;
    const formData = new FormData();
    formData.append('firstName', values.firstName!.trim());
    formData.append('lastName', values.lastName!.trim());
    formData.append('email', values.email!.trim());
    formData.append('username', values.username!.trim());
    formData.append('password', values.password!);
    formData.append('birthdate', values.birthdate!);
    formData.append('bio', values.bio?.trim() || '');
    formData.append('role', values.role || 'usuario');

    const file = this.avatarFile();
    if (file) {
      formData.append('avatar', file);
    }

    this.adminService.createUser(formData).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.successMessage.set('Usuario creado exitosamente.');
        this.userForm.reset({ role: 'usuario' });
        this.removeAvatar();
        this.loadUsers();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const msg = err.error?.message;
        if (typeof msg === 'string') {
          this.errorMessage.set(msg);
        } else if (Array.isArray(msg)) {
          this.errorMessage.set(msg.join(', '));
        } else {
          this.errorMessage.set('No se pudo crear el usuario.');
        }
      },
    });
  }

  openToggleModal(user: User): void {
    this.selectedUser.set(user);
    this.showToggleModal.set(true);
  }

  closeToggleModal(): void {
    this.showToggleModal.set(false);
    this.selectedUser.set(null);
  }

  confirmToggleStatus(): void {
    const user = this.selectedUser();
    if (!user) return;

    this.closeToggleModal();

    const request$ = user.isActive
      ? this.adminService.disableUser(user._id)
      : this.adminService.enableUser(user._id);

    request$.subscribe({
      next: () => {
        this.loadUsers();
      },
      error: (err) => {
        console.error('Error al cambiar estado de usuario:', err);
      },
    });
  }

  getAvatar(user: User): string | null {
    return this.authService.getAvatarUrl(user);
  }

  getInitials(user: User): string {
    return this.authService.getInitials(user);
  }
}
