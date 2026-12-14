"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import { requireAdminSession } from "@/features/auth/server/authorization";
import {
  MIN_PASSWORD_LENGTH,
  hashPassword,
} from "@/features/auth/server/password";
import { pickAppErrorPayload } from "@/features/shared/lib/app-error";
import type { MutationState } from "@/features/shared/types";
import { getUserRepository } from "@/features/users/server/user-repository";

const userSchema = z
  .object({
    name: z.string().trim().max(120).optional(),
    email: z.email("Informe um e-mail valido.").trim().toLowerCase(),
    password: z
      .string()
      .min(
        MIN_PASSWORD_LENGTH,
        `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      )
      .max(200),
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    message: "As senhas nao conferem.",
    path: ["confirm"],
  });

function parseUserForm(formData: FormData) {
  return userSchema.safeParse({
    name: String(formData.get("name") ?? "") || undefined,
    email: formData.get("email"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
}

function failure(error: unknown): MutationState {
  const payload = pickAppErrorPayload(error);

  if (payload) {
    return { ok: false, message: payload.message };
  }

  throw error;
}

/**
 * Primeira configuracao: so funciona enquanto nao existe nenhum usuario.
 * Depois disso, novas contas so podem ser criadas por um admin logado.
 */
export async function setupFirstAdminAction(
  _state: MutationState,
  formData: FormData,
): Promise<MutationState> {
  const users = getUserRepository();

  if ((await users.count()) > 0) {
    return { ok: false, message: "A instalacao ja foi concluida." };
  }

  const parsed = parseUserForm(formData);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message };
  }

  try {
    await users.create({
      email: parsed.data.email,
      name: parsed.data.name,
      role: "admin",
      passwordHash: await hashPassword(parsed.data.password),
    });
  } catch (error) {
    return failure(error);
  }

  redirect("/login?setup=done");
}

export async function createUserAction(
  _state: MutationState,
  formData: FormData,
): Promise<MutationState> {
  await requireAdminSession();

  const parsed = parseUserForm(formData);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message };
  }

  try {
    await getUserRepository().create({
      email: parsed.data.email,
      name: parsed.data.name,
      role: "admin",
      passwordHash: await hashPassword(parsed.data.password),
    });
  } catch (error) {
    return failure(error);
  }

  revalidatePath("/admin/users");

  return { ok: true, message: "Usuario criado." };
}

export async function deleteUserAction(formData: FormData) {
  const session = await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  const users = getUserRepository();

  if (id === session.user.id) {
    throw new Error("Voce nao pode remover o proprio usuario.");
  }

  if ((await users.count()) <= 1) {
    throw new Error("Nao e possivel remover o ultimo usuario.");
  }

  await users.remove(id);
  revalidatePath("/admin/users");
}
