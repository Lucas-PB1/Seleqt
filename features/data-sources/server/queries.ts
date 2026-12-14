import "server-only";

import { requireAdminSession } from "@/features/auth/server/authorization";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import type {
  DataSource,
  DataSourceAdminListItem,
} from "@/features/data-sources/types";

export function toAdminListItem(
  dataSource: DataSource,
): DataSourceAdminListItem {
  const { connectionEnc, ...rest } = dataSource;

  return { ...rest, hasStoredConnection: Boolean(connectionEnc) };
}

export async function listDataSourcesForAdmin(): Promise<
  DataSourceAdminListItem[]
> {
  await requireAdminSession();
  const raw = await getDataSourceRepository().list();

  return raw.map(toAdminListItem);
}

export async function getDataSourceForAdmin(id: string) {
  await requireAdminSession();
  return getDataSourceRepository().get(id);
}
