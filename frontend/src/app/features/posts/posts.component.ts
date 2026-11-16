import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { PostsService } from '../../core/services/posts.service';
import { AuthService } from '../../core/services/auth.service';
import { Post } from '../../core/models/post.model';
import { PostCardComponent } from './components/post-card/post-card.component';

@Component({
  selector: 'app-posts',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PostCardComponent],
  templateUrl: './posts.component.html',
  styleUrls: ['./posts.component.css'],
})
export class PostsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly postsService = inject(PostsService);
  readonly authService = inject(AuthService);

  readonly posts = signal<Post[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isCreating = signal<boolean>(false);
  readonly showCreateForm = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  // Paginación y ordenamiento
  readonly currentSort = signal<'recent' | 'likes'>('recent');
  readonly currentPage = signal<number>(1);
  readonly totalPages = signal<number>(1);
  readonly totalPosts = signal<number>(0);
  readonly pageSize = 6;

  // Formulario de nueva nota
  readonly imagePreview = signal<string | null>(null);
  selectedImageFile: File | null = null;

  readonly postForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    content: ['', [Validators.required, Validators.minLength(2)]],
  });

  ngOnInit(): void {
    this.loadPosts();
  }

  loadPosts(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.postsService
      .getPosts({
        page: this.currentPage(),
        limit: this.pageSize,
        sort: this.currentSort(),
      })
      .subscribe({
        next: (res) => {
          this.posts.set(res.posts);
          this.currentPage.set(res.page);
          this.totalPages.set(res.totalPages);
          this.totalPosts.set(res.total);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set('No se pudieron cargar las publicaciones. Intenta de nuevo.');
          console.error(err);
        },
      });
  }

  setSort(sort: 'recent' | 'likes'): void {
    if (this.currentSort() === sort) return;
    this.currentSort.set(sort);
    this.currentPage.set(1);
    this.loadPosts();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.currentPage.set(page);
    this.loadPosts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleCreateForm(): void {
    this.showCreateForm.update((show) => !show);
    if (!this.showCreateForm()) {
      this.resetForm();
    }
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (!file.type.match(/^image\/(jpeg|jpg|png|webp|gif)$/i)) {
        this.errorMessage.set('Solo se permiten archivos de imagen válidos.');
        return;
      }
      this.selectedImageFile = file;
      const reader = new FileReader();
      reader.onload = () => this.imagePreview.set(reader.result as string);
      reader.readAsDataURL(file);
    }
  }

  removeSelectedImage(): void {
    this.selectedImageFile = null;
    this.imagePreview.set(null);
  }

  resetForm(): void {
    this.postForm.reset();
    this.removeSelectedImage();
    this.errorMessage.set(null);
  }

  onSubmitPost(): void {
    if (this.postForm.invalid) {
      this.postForm.markAllAsTouched();
      return;
    }

    this.isCreating.set(true);
    this.errorMessage.set(null);

    const formData = new FormData();
    formData.append('title', this.postForm.value.title?.trim() || '');
    formData.append('content', this.postForm.value.content?.trim() || '');

    if (this.selectedImageFile) {
      formData.append('image', this.selectedImageFile, this.selectedImageFile.name);
    }

    this.postsService.createPost(formData).subscribe({
      next: (newPost) => {
        this.isCreating.set(false);
        this.showCreateForm.set(false);
        this.resetForm();
        // Recargar el feed para que aparezca arriba
        this.currentPage.set(1);
        this.loadPosts();
      },
      error: (err) => {
        this.isCreating.set(false);
        const serverMsg = err.error?.message;
        this.errorMessage.set(
          typeof serverMsg === 'string' ? serverMsg : 'Error al pegar la nota. Intenta nuevamente.',
        );
      },
    });
  }

  onPostDeleted(postId: string): void {
    this.posts.update((current) => current.filter((p) => p._id !== postId));
    this.totalPosts.update((c) => Math.max(0, c - 1));
    // Si la página quedó vacía y hay páginas previas, retroceder
    if (this.posts().length === 0 && this.currentPage() > 1) {
      this.goToPage(this.currentPage() - 1);
    }
  }
}
