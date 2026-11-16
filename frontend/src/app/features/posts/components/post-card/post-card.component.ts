import { Component, EventEmitter, Input, Output, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Post } from '../../../../core/models/post.model';
import { AuthService } from '../../../../core/services/auth.service';
import { PostsService } from '../../../../core/services/posts.service';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [CommonModule, RouterLink, ModalComponent],
  templateUrl: './post-card.component.html',
  styleUrls: ['./post-card.component.css'],
})
export class PostCardComponent {
  private readonly authService = inject(AuthService);
  private readonly postsService = inject(PostsService);

  @Input({ required: true }) post!: Post;
  @Output() deleted = new EventEmitter<string>();

  readonly menuOpen = signal<boolean>(false);
  readonly showDeleteModal = signal<boolean>(false);
  readonly isLiking = signal<boolean>(false);

  // Estado reactivo local de likes para respuesta instantánea
  readonly likesCount = signal<number>(0);
  readonly userHasLiked = signal<boolean>(false);

  ngOnInit(): void {
    const currentUserId = this.authService.currentUser()?._id;
    const initialLikes = this.post.likes || [];
    this.likesCount.set(this.post.likesCount !== undefined ? this.post.likesCount : initialLikes.length);
    
    // Validar si el usuario actual está en la lista de likes
    const hasLiked = currentUserId ? initialLikes.some((id: any) => {
      const stringId = typeof id === 'object' ? id._id?.toString() || id.toString() : id.toString();
      return stringId === currentUserId;
    }) : false;

    this.userHasLiked.set(hasLiked);
  }

  canDelete(): boolean {
    const currentUser = this.authService.currentUser();
    if (!currentUser) return false;
    if (currentUser.role === 'administrador') return true;
    const authorId = typeof this.post.author === 'object' ? this.post.author._id : this.post.author;
    return authorId === currentUser._id;
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  openDeleteModal(): void {
    this.closeMenu();
    this.showDeleteModal.set(true);
  }

  confirmDelete(): void {
    this.showDeleteModal.set(false);
    this.postsService.deletePost(this.post._id).subscribe({
      next: () => {
        this.deleted.emit(this.post._id);
      },
      error: (err) => {
        console.error('Error al eliminar la publicación:', err);
      },
    });
  }

  toggleLike(): void {
    if (this.isLiking()) return;
    this.isLiking.set(true);

    const currentlyLiked = this.userHasLiked();
    if (currentlyLiked) {
      // Quitar me gusta
      this.postsService.unlikePost(this.post._id).subscribe({
        next: (res) => {
          this.userHasLiked.set(false);
          this.likesCount.set(res.likesCount);
          this.isLiking.set(false);
        },
        error: () => this.isLiking.set(false),
      });
    } else {
      // Dar me gusta
      this.postsService.likePost(this.post._id).subscribe({
        next: (res) => {
          this.userHasLiked.set(true);
          this.likesCount.set(res.likesCount);
          this.isLiking.set(false);
        },
        error: () => this.isLiking.set(false),
      });
    }
  }

  getAuthorAvatar(): string | null {
    if (!this.post.author) return null;
    return this.authService.getAvatarUrl(this.post.author);
  }

  getAuthorInitials(): string {
    if (!this.post.author) return 'P';
    const first = this.post.author.firstName?.charAt(0) || '';
    const last = this.post.author.lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || 'P';
  }

  getPostImageUrl(): string | null {
    return this.postsService.getImageUrl(this.post.imageUrl);
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
}
