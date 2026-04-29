export type UserRole = "admin" | "viewer";

export type UserProfile = {
  id: string;
  email: string;
  name?: string;
  image?: string;
  role: UserRole;
  avatarStoragePath?: string;
  createdAt: string;
  updatedAt: string;
};

export type UpsertUserProfileInput = {
  id: string;
  email: string;
  name?: string;
  image?: string;
  role: UserRole;
};
