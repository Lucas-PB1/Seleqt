import type { Session } from "next-auth";
import { redirect } from "next/navigation";

import "server-only";

import { auth } from "@/auth";
import { forbidden, unauthorized } from "@/features/shared/lib/app-error";
import { nowIso } from "@/features/shared/lib/dates";
import { getUserRepository } from "@/features/users/server/user-repository";
import type { UserProfile } from "@/features/users/types";

export type AdminSession = {
  user: UserProfile;
};

function profileFromSessionUser(
  sessionUser: Session["user"],
): UserProfile | null {
  if (sessionUser.role !== "admin" || !sessionUser.email) {
    return null;
  }

  const timestamp = nowIso();

  return {
    id: sessionUser.id,
    email: sessionUser.email,
    name: sessionUser.name ?? undefined,
    image: sessionUser.image ?? undefined,
    role: "admin",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export async function getOptionalAdminSession(): Promise<AdminSession | null> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return null;
  }

  const user = await getUserRepository().getById(userId);

  if (user?.role === "admin") {
    return { user };
  }

  const sessionProfile = profileFromSessionUser(session.user);

  if (!sessionProfile) {
    return null;
  }

  return { user: sessionProfile };
}

export async function requireAdminSession(): Promise<AdminSession> {
  const adminSession = await getOptionalAdminSession();

  if (!adminSession) {
    throw unauthorized();
  }

  return adminSession;
}

export async function requireAdminPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await getUserRepository().getById(session.user.id);

  if (user?.role === "admin") {
    return { user };
  }

  const sessionProfile = profileFromSessionUser(session.user);

  if (!sessionProfile) {
    throw forbidden("Usuario sem permissao de admin.");
  }

  return { user: sessionProfile };
}
