import {
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
  signal,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Post } from '../../../../core/models/post.model';
import { AuthService } from '../../../../core/services/auth.service';
import { PostsService } from '../../../../core/services/posts.service';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { StickyNoteTiltDirective } from '../../../../shared/directives/sticky-note-tilt.directive';
import { ClickOutsideDirective } from '../../../../shared/directives/click-outside.directive';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { TruncatePipe } from '../../../../shared/pipes/truncate.pipe';

@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [
    CommonModule,
    ModalComponent,
    StickyNoteTiltDirective,
    ClickOutsideDirective,
    RelativeTimePipe,
    TruncatePipe,
  ],
  templateUrl: './post-card.component.html',
  styleUrls: ['./post-card.component.css'],
})
export class PostCardComponent implements OnInit {
  private readonly router = inject(Router);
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
    this.likesCount.set(
      this.post.likesCount !== undefined
        ? this.post.likesCount
        : initialLikes.length,
    );

    const hasLiked = currentUserId
      ? initialLikes.some((id: any) => {
          const stringId =
            typeof id === 'object'
              ? id._id?.toString() || id.toString()
              : id.toString();
          return stringId === currentUserId;
        })
      : false;

    this.userHasLiked.set(hasLiked);
  }

  goToDetail(): void {
    if (this.post?._id) {
      this.router.navigate(['/posts', this.post._id]);
    }
  }

  canDelete(): boolean {
    const currentUser = this.authService.currentUser();
    if (!currentUser) return false;
    if (currentUser.role === 'administrador') return true;
    const authorId =
      typeof this.post.author === 'object'
        ? this.post.author._id
        : this.post.author;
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

  closeDeleteModal(): void {
    this.showDeleteModal.set(false);
  }

  confirmDelete(): void {
    this.closeDeleteModal();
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
    const currentLikes = this.likesCount();

    // Optimistic UI update
    this.userHasLiked.set(!currentlyLiked);
    this.likesCount.set(
      currentlyLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1,
    );

    const request$ = currentlyLiked
      ? this.postsService.unlikePost(this.post._id)
      : this.postsService.likePost(this.post._id);

    request$.subscribe({
      next: (res: { message: string; likesCount: number; isLiked: boolean }) => {
        this.isLiking.set(false);
        this.likesCount.set(res.likesCount);
        this.userHasLiked.set(res.isLiked);
      },
      error: (err: unknown) => {
        this.isLiking.set(false);
        // Rollback
        this.userHasLiked.set(currentlyLiked);
        this.likesCount.set(currentLikes);
        console.error('Error al cambiar me gusta:', err);
      },
    });
  }

  getAuthorAvatar(): string | null {
    if (!this.post.author || !this.post.author.avatarUrl) return null;
    return this.authService.getAvatarUrl(this.post.author);
  }

  getAuthorInitials(): string {
    return this.authService.getInitials(this.post.author);
  }

  getPostImageUrl(): string | null {
    return this.postsService.getImageUrl(this.post.imageUrl);
  }
}
