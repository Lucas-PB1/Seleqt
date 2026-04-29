import "server-only";

import { requireAdminSession } from "@/features/auth/server/authorization";
import type {
  DataSource,
  DataSourceAdminListItem,
} from "@/features/data-sources/types";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";

export function toAdminListItem(dataSource: DataSource): DataSourceAdminListItem {
  const { postgresConnectionEnc, ...rest } = dataSource;

  return {
    ...rest,
    hasStoredPostgresUrl: Boolean(postgresConnectionEnc),
  };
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
