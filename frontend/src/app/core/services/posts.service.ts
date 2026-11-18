import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Post, PostsResponse, PostItColor } from '../models/post.model';
import { Comment, CommentsResponse } from '../models/comment.model';
import { environment } from '../../../environments/environment';

const PASTEL_COLORS: PostItColor[] = ['yellow', 'pink', 'green', 'blue', 'orange', 'purple'];

@Injectable({
  providedIn: 'root',
})
export class PostsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  private getColorForId(id: string, index: number = 0): PostItColor {
    if (!id) return PASTEL_COLORS[index % PASTEL_COLORS.length];
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const idx = Math.abs(hash) % PASTEL_COLORS.length;
    return PASTEL_COLORS[idx];
  }

  getPosts(params: {
    limit?: number;
    page?: number;
    offset?: number;
    sort?: 'recent' | 'likes';
    authorId?: string;
  }): Observable<PostsResponse> {
    let httpParams = new HttpParams();

    if (params.limit !== undefined) {
      httpParams = httpParams.set('limit', params.limit.toString());
    }
    if (params.page !== undefined) {
      httpParams = httpParams.set('page', params.page.toString());
    }
    if (params.offset !== undefined) {
      httpParams = httpParams.set('offset', params.offset.toString());
    }
    if (params.sort) {
      httpParams = httpParams.set('sort', params.sort);
    }
    if (params.authorId) {
      httpParams = httpParams.set('authorId', params.authorId);
    }

    return this.http.get<PostsResponse>(`${this.apiUrl}/posts`, { params: httpParams }).pipe(
      map((res) => {
        return {
          ...res,
          posts: res.posts.map((post, idx) => ({
            ...post,
            color: this.getColorForId(post._id, idx),
          })),
        };
      }),
    );
  }

  getLatestUserPosts(authorId: string): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.apiUrl}/posts/user/${authorId}`).pipe(
      map((posts) =>
        posts.map((post, idx) => ({
          ...post,
          color: this.getColorForId(post._id, idx),
        })),
      ),
    );
  }

  getPostById(id: string): Observable<Post> {
    return this.http.get<Post>(`${this.apiUrl}/posts/${id}`).pipe(
      map((post) => ({
        ...post,
        color: this.getColorForId(post._id),
      })),
    );
  }

  createPost(formData: FormData): Observable<Post> {
    return this.http.post<Post>(`${this.apiUrl}/posts`, formData).pipe(
      map((post) => ({
        ...post,
        color: this.getColorForId(post._id),
      })),
    );
  }

  deletePost(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/posts/${id}`);
  }

  likePost(id: string): Observable<{ message: string; likesCount: number; isLiked: boolean }> {
    return this.http.post<{ message: string; likesCount: number; isLiked: boolean }>(
      `${this.apiUrl}/posts/${id}/like`,
      {},
    );
  }

  unlikePost(id: string): Observable<{ message: string; likesCount: number; isLiked: boolean }> {
    return this.http.delete<{ message: string; likesCount: number; isLiked: boolean }>(
      `${this.apiUrl}/posts/${id}/like`,
    );
  }

  getImageUrl(path?: string): string | null {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return `${this.apiUrl}${path}`;
  }

  getPostComments(postId: string, page: number = 1, limit: number = 5): Observable<CommentsResponse> {
    const params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());
    return this.http.get<CommentsResponse>(`${this.apiUrl}/posts/${postId}/comments`, { params }).pipe(
      map((res) => ({
        ...res,
        comments: res.comments.map((comment, idx) => ({
          ...comment,
          color: this.getColorForId(comment._id, idx + 1),
          replies: (comment.replies || []).map((reply, rIdx) => ({
            ...reply,
            color: this.getColorForId(reply._id, rIdx + 2),
          })),
        })),
      })),
    );
  }

  addComment(postId: string, content: string, parentCommentId?: string): Observable<Comment> {
    const body: { content: string; parentCommentId?: string } = { content };
    if (parentCommentId) {
      body.parentCommentId = parentCommentId;
    }
    return this.http.post<Comment>(`${this.apiUrl}/posts/${postId}/comments`, body).pipe(
      map((comment) => ({
        ...comment,
        color: this.getColorForId(comment._id),
      })),
    );
  }

  updateComment(commentId: string, content: string): Observable<Comment> {
    return this.http.put<Comment>(`${this.apiUrl}/comments/${commentId}`, { content }).pipe(
      map((comment) => ({
        ...comment,
        color: this.getColorForId(comment._id),
      })),
    );
  }
}
