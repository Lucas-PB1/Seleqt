"use server";

import { revalidatePath } from "next/cache";

import { requireAdminSession } from "@/features/auth/server/authorization";
import { dataSourceInputSchema } from "@/features/data-sources/lib/validation";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import { optionalString } from "@/features/shared/lib/nullable";

function parseDataSourceForm(formData: FormData) {
  return dataSourceInputSchema.parse({
    name: formData.get("name"),
    type: "postgres",
    connectionRef: formData.get("connectionRef"),
    schemaVersion: optionalString(formData.get("schemaVersion")),
    schemaDoc: optionalString(formData.get("schemaDoc")),
  });
}

export async function createDataSourceAction(formData: FormData) {
  await requireAdminSession();
  await getDataSourceRepository().create(parseDataSourceForm(formData));
  revalidatePath("/admin/data-sources");
}

export async function updateDataSourceAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  await getDataSourceRepository().update(id, parseDataSourceForm(formData));
  revalidatePath("/admin/data-sources");
}

export async function deleteDataSourceAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  await getDataSourceRepository().delete(id);
  revalidatePath("/admin/data-sources");
}
