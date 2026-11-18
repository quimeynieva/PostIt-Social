import { User } from './user.model';

export type PostItColor = 'yellow' | 'pink' | 'green' | 'blue' | 'orange' | 'purple';

export interface Post {
  _id: string;
  title: string;
  content: string;
  imageUrl?: string;
  author: User;
  likes: string[];
  likesCount?: number;
  commentsCount?: number;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  color?: PostItColor;
}

export interface PostsResponse {
  posts: Post[];
  total: number;
  page: number;
  totalPages: number;
  limit: number;
}
