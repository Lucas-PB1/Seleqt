import "server-only";

import { conflict, notFound } from "@/features/shared/lib/app-error";
import { nowIso, toIsoDate } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { type Doc, documents } from "@/features/shared/server/database";
import type { CreateUserInput, UserProfile } from "@/features/users/types";

const COLLECTION = "users";

export type UserRepository = {
  getById(id: string): Promise<UserProfile | null>;
  getByEmail(email: string): Promise<UserProfile | null>;
  /** Para login: devolve também o hash da senha. */
  getAuthByEmail(
    email: string,
  ): Promise<{ user: UserProfile; passwordHash: string } | null>;
  list(): Promise<UserProfile[]>;
  count(): Promise<number>;
  create(input: CreateUserInput): Promise<UserProfile>;
  setPasswordHash(id: string, passwordHash: string): Promise<void>;
  remove(id: string): Promise<void>;
};

function toProfile(data: Doc & { id: string }): UserProfile {
  return {
    id: data.id,
    email: String(data.email ?? ""),
    name: typeof data.name === "string" ? data.name : undefined,
    role: data.role === "viewer" ? "viewer" : "admin",
    createdAt: toIsoDate(data.createdAt),
    updatedAt: toIsoDate(data.updatedAt),
  };
}

class SqliteUserRepository implements UserRepository {
  async getById(id: string) {
    const data = await documents.get(COLLECTION, id);

    return data ? toProfile(data) : null;
  }

  async getByEmail(email: string) {
    const data = await documents.findOne(
      COLLECTION,
      "email",
      email.toLowerCase(),
    );

    return data ? toProfile(data) : null;
  }

  async getAuthByEmail(email: string) {
    const data = await documents.findOne(
      COLLECTION,
      "email",
      email.toLowerCase(),
    );

    if (!data || typeof data.passwordHash !== "string") {
      return null;
    }

    return { user: toProfile(data), passwordHash: data.passwordHash };
  }

  async list() {
    const items = await documents.list(COLLECTION);

    return items
      .map(toProfile)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async count() {
    return documents.count(COLLECTION);
  }

  async create(input: CreateUserInput) {
    const email = input.email.trim().toLowerCase();

    if (await documents.findOne(COLLECTION, "email", email)) {
      throw conflict("Ja existe um usuario com esse e-mail.");
    }

    const timestamp = nowIso();
    const id = createId("usr");

    await documents.put(COLLECTION, id, {
      email,
      name: input.name,
      role: input.role,
      passwordHash: input.passwordHash,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    return toProfile({
      id,
      email,
      name: input.name,
      role: input.role,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  async setPasswordHash(id: string, passwordHash: string) {
    const data = await documents.get(COLLECTION, id);

    if (!data) {
      throw notFound("Usuario nao encontrado.");
    }

    await documents.put(COLLECTION, id, {
      ...data,
      passwordHash,
      updatedAt: nowIso(),
    });
  }

  async remove(id: string) {
    await documents.remove(COLLECTION, id);
  }
}

export function getUserRepository(): UserRepository {
  return new SqliteUserRepository();
}
