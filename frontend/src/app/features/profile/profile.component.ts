import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PostsService } from '../../core/services/posts.service';
import { Post } from '../../core/models/post.model';
import { PostCardComponent } from '../posts/components/post-card/post-card.component';
import { RoleFormatPipe } from '../../shared/pipes/role-format.pipe';
import { RoleBadgeStyleDirective } from '../../shared/directives/role-badge-style.directive';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    PostCardComponent,
    RoleFormatPipe,
    RoleBadgeStyleDirective,
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css'],
})
export class ProfileComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly postsService = inject(PostsService);

  readonly userPosts = signal<Post[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user?._id) {
      this.loadUserLatestPosts(user._id);
    }
  }

  loadUserLatestPosts(userId: string): void {
    this.isLoading.set(true);
    this.postsService.getLatestUserPosts(userId).subscribe({
      next: (posts) => {
        this.userPosts.set(posts);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set('No se pudieron cargar tus publicaciones recientes.');
        console.error(err);
      },
    });
  }

  formatBirthdate(dateStr?: string): string {
    if (!dateStr) return 'No especificada';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  onPostDeleted(postId: string): void {
    this.userPosts.update((posts) => posts.filter((p) => p._id !== postId));
  }
}
