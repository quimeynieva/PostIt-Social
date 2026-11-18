import { User } from './user.model';
import { PostItColor } from './post.model';

export interface Comment {
  _id: string;
  post: string;
  author: User;
  content: string;
  isEdited: boolean;
  isDeleted?: boolean;
  parentComment?: string | null;
  replies?: Comment[];
  createdAt: string;
  updatedAt: string;
  color?: PostItColor;
}

export interface CommentsResponse {
  comments: Comment[];
  total: number;
  limit: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
}
