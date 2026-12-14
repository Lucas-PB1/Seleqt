export type UserRole = "admin" | "viewer";

export type UserProfile = {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
};

export type CreateUserInput = {
  email: string;
  name?: string;
  role: UserRole;
  passwordHash: string;
};
