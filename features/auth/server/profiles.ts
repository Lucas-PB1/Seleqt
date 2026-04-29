import "server-only";

import { isEmailAllowedAsAdmin } from "@/features/auth/server/admin-allowlist";
import { forbidden } from "@/features/shared/lib/app-error";
import { getUserRepository } from "@/features/users/server/user-repository";
import type { UserProfile } from "@/features/users/types";

export type EnsureAdminProfileInput = {
  id: string;
  email: string;
  name?: string;
  image?: string;
};

export async function ensureAdminProfile(
  input: EnsureAdminProfileInput,
): Promise<UserProfile> {
  if (!isEmailAllowedAsAdmin(input.email)) {
    throw forbidden("Este e-mail nao esta autorizado no admin.");
  }

  return getUserRepository().upsert({
    id: input.id,
    email: input.email.toLowerCase(),
    name: input.name,
    image: input.image,
    role: "admin",
  });
}
