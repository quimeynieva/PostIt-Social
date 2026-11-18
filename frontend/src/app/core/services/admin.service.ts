import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';
import {
  PostsByUserStat,
  CommentsByDateStat,
  CommentsByPostStat,
} from '../models/stats.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/users`);
  }

  createUser(formData: FormData): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/users`, formData);
  }

  disableUser(id: string): Observable<{ message: string; user: User }> {
    return this.http.delete<{ message: string; user: User }>(
      `${this.apiUrl}/users/${id}`,
    );
  }

  enableUser(id: string): Observable<{ message: string; user: User }> {
    return this.http.post<{ message: string; user: User }>(
      `${this.apiUrl}/users/${id}/enable`,
      {},
    );
  }

  getStatsPostsByUser(
    startDate?: string,
    endDate?: string,
  ): Observable<PostsByUserStat[]> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);
    return this.http.get<PostsByUserStat[]>(
      `${this.apiUrl}/stats/posts-by-user`,
      { params },
    );
  }

  getStatsCommentsByDate(
    startDate?: string,
    endDate?: string,
  ): Observable<CommentsByDateStat[]> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);
    return this.http.get<CommentsByDateStat[]>(
      `${this.apiUrl}/stats/comments-by-date`,
      { params },
    );
  }

  getStatsCommentsByPost(
    startDate?: string,
    endDate?: string,
  ): Observable<CommentsByPostStat[]> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);
    return this.http.get<CommentsByPostStat[]>(
      `${this.apiUrl}/stats/comments-by-post`,
      { params },
    );
  }
}
