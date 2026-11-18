export interface PostsByUserStat {
  _id: string;
  count: number;
  userId: string;
  username: string;
  fullName: string;
}

export interface CommentsByDateStat {
  date: string;
  count: number;
}

export interface CommentsByPostStat {
  _id: string;
  count: number;
  postId: string;
  postTitle: string;
}
