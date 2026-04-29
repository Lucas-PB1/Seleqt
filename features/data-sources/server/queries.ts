import "server-only";

import { requireAdminSession } from "@/features/auth/server/authorization";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";

export async function listDataSourcesForAdmin() {
  await requireAdminSession();
  return getDataSourceRepository().list();
}

export async function getDataSourceForAdmin(id: string) {
  await requireAdminSession();
  return getDataSourceRepository().get(id);
}
