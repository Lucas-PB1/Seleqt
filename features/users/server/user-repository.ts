import "server-only";

import { nowIso, toIsoDate } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { sharedMemoryMap } from "@/features/shared/server/memory-store";
import { getOptionalFirestore } from "@/features/shared/server/firebase-admin";
import type {
  UpsertUserProfileInput,
  UserProfile,
} from "@/features/users/types";

export type UserRepository = {
  getById(id: string): Promise<UserProfile | null>;
  getByEmail(email: string): Promise<UserProfile | null>;
  upsert(input: UpsertUserProfileInput): Promise<UserProfile>;
};

const memoryUsers = sharedMemoryMap<UserProfile>("users");

function normalizeUser(id: string, data: Record<string, unknown>): UserProfile {
  return {
    id,
    email: String(data.email ?? ""),
    name: typeof data.name === "string" ? data.name : undefined,
    image: typeof data.image === "string" ? data.image : undefined,
    role: data.role === "viewer" ? "viewer" : "admin",
    avatarStoragePath:
      typeof data.avatarStoragePath === "string"
        ? data.avatarStoragePath
        : undefined,
    createdAt: toIsoDate(data.createdAt),
    updatedAt: toIsoDate(data.updatedAt),
  };
}

class MemoryUserRepository implements UserRepository {
  async getById(id: string) {
    return memoryUsers.get(id) ?? null;
  }

  async getByEmail(email: string) {
    const normalizedEmail = email.toLowerCase();
    return (
      [...memoryUsers.values()].find(
        (user) => user.email.toLowerCase() === normalizedEmail,
      ) ?? null
    );
  }

  async upsert(input: UpsertUserProfileInput) {
    const existing = memoryUsers.get(input.id);
    const timestamp = nowIso();
    const user: UserProfile = {
      id: input.id || createId("usr"),
      email: input.email,
      name: input.name,
      image: input.image,
      role: input.role,
      avatarStoragePath: existing?.avatarStoragePath,
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };

    memoryUsers.set(user.id, user);
    return user;
  }
}

class FirestoreUserRepository implements UserRepository {
  constructor(
    private readonly firestore: NonNullable<
      ReturnType<typeof getOptionalFirestore>
    >,
  ) {}

  async getById(id: string) {
    const snapshot = await this.firestore.collection("users").doc(id).get();

    if (!snapshot.exists) {
      return null;
    }

    return normalizeUser(snapshot.id, snapshot.data() ?? {});
  }

  async getByEmail(email: string) {
    const snapshot = await this.firestore
      .collection("users")
      .where("email", "==", email.toLowerCase())
      .limit(1)
      .get();
    const [doc] = snapshot.docs;

    if (!doc) {
      return null;
    }

    return normalizeUser(doc.id, doc.data());
  }

  async upsert(input: UpsertUserProfileInput) {
    const ref = this.firestore.collection("users").doc(input.id);
    const existing = await ref.get();
    const timestamp = nowIso();
    const data = {
      email: input.email.toLowerCase(),
      name: input.name ?? null,
      image: input.image ?? null,
      role: input.role,
      createdAt: existing.exists
        ? (existing.data()?.createdAt ?? timestamp)
        : timestamp,
      updatedAt: timestamp,
    };

    await ref.set(data, { merge: true });

    return normalizeUser(input.id, data);
  }
}

export function getUserRepository(): UserRepository {
  const firestore = getOptionalFirestore();

  if (firestore) {
    return new FirestoreUserRepository(firestore);
  }

  return new MemoryUserRepository();
}
