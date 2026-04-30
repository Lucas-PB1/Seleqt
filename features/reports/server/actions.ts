"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdminSession } from "@/features/auth/server/authorization";
import {
  parseColumnPresentation,
  parseParameterDefinitions,
  reportInputSchema,
} from "@/features/reports/lib/validation";
import { getReportRepository } from "@/features/reports/server/report-repository";
import { slugify } from "@/features/shared/lib/ids";
import { checkboxValue, optionalString } from "@/features/shared/lib/nullable";
import { hashSecret } from "@/features/shared/server/crypto";

function parseDefaultTimezone(formData: FormData) {
  const raw = formData.get("defaultTimezone");
  if (typeof raw !== "string") {
    return undefined;
  }

  const trimmed = raw.trim();
  return trimmed.length === 0 ? "" : trimmed;
}

function parseReportForm(formData: FormData) {
  const publicToken = optionalString(formData.get("publicToken"));
  const rawSlug =
    optionalString(formData.get("publicSlug")) ??
    slugify(String(formData.get("name") ?? ""));

  return reportInputSchema.parse({
    name: formData.get("name"),
    description: optionalString(formData.get("description")),
    dataSourceId: formData.get("dataSourceId"),
    sql: formData.get("sql"),
    parameterDefinitions: parseParameterDefinitions(
      String(formData.get("parameterDefinitions") ?? ""),
    ),
    status: formData.get("status") === "published" ? "published" : "draft",
    publicEnabled: checkboxValue(formData.get("publicEnabled")),
    publicSlug: rawSlug,
    publicAccess: formData.get("publicAccess") === "token" ? "token" : "open",
    publicTokenHash: publicToken ? hashSecret(publicToken) : undefined,
    defaultTimezone: parseDefaultTimezone(formData),
    columnPresentation: parseColumnPresentation(
      String(formData.get("columnPresentation") ?? ""),
    ),
  });
}

export async function createReportAction(formData: FormData) {
  await requireAdminSession();
  const report = await getReportRepository().create(parseReportForm(formData));
  revalidatePath("/admin/reports");
  redirect(`/admin/reports/${report.id}`);
}

export async function updateReportAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  const existing = await getReportRepository().get(id);
  const parsed = parseReportForm(formData);

  await getReportRepository().update(id, {
    ...parsed,
    publicTokenHash: parsed.publicTokenHash ?? existing?.publicTokenHash,
  });
  revalidatePath("/admin/reports");
  revalidatePath(`/admin/reports/${id}`);
}

export async function deleteReportAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  await getReportRepository().delete(id);
  revalidatePath("/admin/reports");
  redirect("/admin/reports");
}
