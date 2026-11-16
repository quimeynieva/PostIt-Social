export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  birthdate: string;
  bio?: string;
  avatarUrl?: string;
  role: 'usuario' | 'administrador' | string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
