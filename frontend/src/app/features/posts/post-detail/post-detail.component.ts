import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PostsService } from '../../../core/services/posts.service';
import { AuthService } from '../../../core/services/auth.service';
import { Post } from '../../../core/models/post.model';
import { Comment } from '../../../core/models/comment.model';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';

@Component({
  selector: 'app-post-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ModalComponent, RelativeTimePipe],
  templateUrl: './post-detail.component.html',
  styleUrls: ['./post-detail.component.css'],
})
export class PostDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  readonly postsService = inject(PostsService);
  readonly authService = inject(AuthService);

  readonly post = signal<Post | null>(null);
  readonly comments = signal<Comment[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly isCommentsLoading = signal<boolean>(false);
  readonly isSubmittingComment = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  // Paginación de comentarios
  readonly currentCommentPage = signal<number>(1);
  readonly hasMoreComments = signal<boolean>(false);
  readonly totalComments = signal<number>(0);
  readonly commentPageSize = 5;

  // Likes locales
  readonly likesCount = signal<number>(0);
  readonly userHasLiked = signal<boolean>(false);
  readonly isLiking = signal<boolean>(false);

  // Formulario nuevo comentario
  readonly commentForm = this.fb.group({
    content: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(500)]],
  });

  // Edición inline de comentarios
  readonly editingCommentId = signal<string | null>(null);
  readonly editContent = signal<string>('');
  readonly isSavingEdit = signal<boolean>(false);

  // Respuesta anidada a comentarios
  readonly replyingToCommentId = signal<string | null>(null);
  readonly replyContent = signal<string>('');
  readonly isSubmittingReply = signal<boolean>(false);

  // Modal de confirmación para eliminar publicación
  readonly showDeleteModal = signal<boolean>(false);

  ngOnInit(): void {
    const postId = this.route.snapshot.paramMap.get('id');
    if (!postId) {
      this.router.navigate(['/posts']);
      return;
    }
    this.loadPostData(postId);
  }

  loadPostData(postId: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.postsService.getPostById(postId).subscribe({
      next: (post) => {
        this.post.set(post);
        const currentUserId = this.authService.currentUser()?._id;
        const initialLikes = post.likes || [];
        this.likesCount.set(post.likesCount !== undefined ? post.likesCount : initialLikes.length);
        
        const hasLiked = currentUserId ? initialLikes.some((id: any) => {
          const stringId = typeof id === 'object' ? id._id?.toString() || id.toString() : id.toString();
          return stringId === currentUserId;
        }) : false;
        this.userHasLiked.set(hasLiked);

        this.isLoading.set(false);
        this.loadComments(postId, 1, false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set('No se pudo encontrar la nota adhesiva solicitada.');
        console.error(err);
      },
    });
  }

  loadComments(postId: string, page: number, append: boolean = false): void {
    this.isCommentsLoading.set(true);
    this.postsService.getPostComments(postId, page, this.commentPageSize).subscribe({
      next: (res) => {
        if (append) {
          this.comments.update((existing) => [...existing, ...res.comments]);
        } else {
          this.comments.set(res.comments);
        }
        this.currentCommentPage.set(res.page);
        this.hasMoreComments.set(res.hasMore);
        this.totalComments.set(res.total);
        this.isCommentsLoading.set(false);
      },
      error: (err) => {
        this.isCommentsLoading.set(false);
        console.error('Error al cargar comentarios:', err);
      },
    });
  }

  loadMoreComments(): void {
    const currentPost = this.post();
    if (!currentPost || !this.hasMoreComments() || this.isCommentsLoading()) return;
    this.loadComments(currentPost._id, this.currentCommentPage() + 1, true);
  }

  toggleLike(): void {
    const currentPost = this.post();
    if (!currentPost || this.isLiking()) return;
    this.isLiking.set(true);

    if (this.userHasLiked()) {
      this.postsService.unlikePost(currentPost._id).subscribe({
        next: (res) => {
          this.userHasLiked.set(false);
          this.likesCount.set(res.likesCount);
          this.isLiking.set(false);
        },
        error: () => this.isLiking.set(false),
      });
    } else {
      this.postsService.likePost(currentPost._id).subscribe({
        next: (res) => {
          this.userHasLiked.set(true);
          this.likesCount.set(res.likesCount);
          this.isLiking.set(false);
        },
        error: () => this.isLiking.set(false),
      });
    }
  }

  onSubmitComment(): void {
    const currentPost = this.post();
    if (!currentPost || this.commentForm.invalid) {
      this.commentForm.markAllAsTouched();
      return;
    }

    const content = this.commentForm.value.content?.trim();
    if (!content) return;

    this.isSubmittingComment.set(true);
    this.postsService.addComment(currentPost._id, content).subscribe({
      next: (newComment) => {
        this.commentForm.reset();
        const commentWithReplies: Comment = {
          ...newComment,
          replies: [],
        };
        this.comments.update((list) => [commentWithReplies, ...list]);
        this.totalComments.update((t) => t + 1);
        this.isSubmittingComment.set(false);
      },
      error: (err) => {
        this.isSubmittingComment.set(false);
        console.error('Error al enviar comentario:', err);
      },
    });
  }

  startReply(commentId: string): void {
    this.replyingToCommentId.set(commentId);
    this.replyContent.set('');
  }

  cancelReply(): void {
    this.replyingToCommentId.set(null);
    this.replyContent.set('');
  }

  onReplyContentChange(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.replyContent.set(textarea.value);
  }

  submitReply(parentCommentId: string): void {
    const currentPost = this.post();
    const content = this.replyContent().trim();
    if (!currentPost || !content || this.isSubmittingReply()) return;

    this.isSubmittingReply.set(true);
    this.postsService.addComment(currentPost._id, content, parentCommentId).subscribe({
      next: (newReply) => {
        this.comments.update((list) =>
          list.map((c) => {
            if (c._id === parentCommentId) {
              const currentReplies = c.replies || [];
              return {
                ...c,
                replies: [...currentReplies, newReply],
              };
            }
            return c;
          }),
        );
        this.totalComments.update((t) => t + 1);
        this.isSubmittingReply.set(false);
        this.cancelReply();
      },
      error: (err) => {
        this.isSubmittingReply.set(false);
        console.error('Error al enviar respuesta al comentario:', err);
      },
    });
  }

  startEditComment(comment: Comment): void {
    this.editingCommentId.set(comment._id);
    this.editContent.set(comment.content);
  }

  cancelEditComment(): void {
    this.editingCommentId.set(null);
    this.editContent.set('');
  }

  onEditContentChange(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.editContent.set(textarea.value);
  }

  saveEditComment(commentId: string): void {
    const updatedText = this.editContent().trim();
    if (!updatedText) return;

    this.isSavingEdit.set(true);
    this.postsService.updateComment(commentId, updatedText).subscribe({
      next: (updatedComment) => {
        this.comments.update((list) =>
          list.map((c) => {
            if (c._id === commentId) {
              return { ...c, content: updatedComment.content, isEdited: true };
            }
            if (c.replies && c.replies.some((r) => r._id === commentId)) {
              return {
                ...c,
                replies: c.replies.map((r) =>
                  r._id === commentId ? { ...r, content: updatedComment.content, isEdited: true } : r,
                ),
              };
            }
            return c;
          }),
        );
        this.isSavingEdit.set(false);
        this.cancelEditComment();
      },
      error: (err) => {
        this.isSavingEdit.set(false);
        console.error('Error al editar comentario:', err);
      },
    });
  }

  canEditComment(comment: Comment): boolean {
    const currentUserId = this.authService.currentUser()?._id;
    if (!currentUserId || !comment.author) return false;
    const authorId = typeof comment.author === 'object' ? comment.author._id : comment.author;
    return authorId === currentUserId;
  }

  canDeletePost(): boolean {
    const currentUser = this.authService.currentUser();
    const currentPost = this.post();
    if (!currentUser || !currentPost) return false;
    if (currentUser.role === 'administrador') return true;
    const authorId = typeof currentPost.author === 'object' ? currentPost.author._id : currentPost.author;
    return authorId === currentUser._id;
  }

  confirmDeletePost(): void {
    const currentPost = this.post();
    if (!currentPost) return;
    this.showDeleteModal.set(false);
    this.postsService.deletePost(currentPost._id).subscribe({
      next: () => {
        this.router.navigate(['/posts']);
      },
      error: (err) => console.error(err),
    });
  }

  getAuthorAvatar(user?: any): string | null {
    if (!user) return null;
    return this.authService.getAvatarUrl(user);
  }

  getAuthorInitials(user?: any): string {
    if (!user) return 'P';
    const first = user.firstName?.charAt(0) || '';
    const last = user.lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || 'P';
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}
