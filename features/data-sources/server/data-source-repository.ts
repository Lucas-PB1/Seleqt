import "server-only";

import { normalizeDataSourceType } from "@/features/data-sources/lib/engines";
import type {
  DataSource,
  DataSourceCreateInput,
  DataSourceUpdateInput,
} from "@/features/data-sources/types";
import { notFound } from "@/features/shared/lib/app-error";
import { nowIso, toIsoDate } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { type Doc, documents } from "@/features/shared/server/database";
import { encryptConnectionUrlForStorage } from "@/features/shared/server/postgres-url-crypto";

export type DataSourceRepository = {
  list(): Promise<DataSource[]>;
  get(id: string): Promise<DataSource | null>;
  create(input: DataSourceCreateInput): Promise<DataSource>;
  update(id: string, input: DataSourceUpdateInput): Promise<DataSource>;
  delete(id: string): Promise<void>;
};

const COLLECTION = "dataSources";

function mergeStoredConnectionEncOnUpdate(
  existing: DataSource,
  input: DataSourceUpdateInput,
): string | undefined {
  if (input.clearStoredConnection) {
    return undefined;
  }

  if (input.connectionUrl?.trim()) {
    return encryptConnectionUrlForStorage(input.connectionUrl.trim());
  }

  return existing.connectionEnc;
}

function normalizeDataSource(data: Doc & { id: string }): DataSource {
  return {
    id: data.id,
    name: String(data.name ?? ""),
    type: normalizeDataSourceType(data.type),
    connectionEnc:
      typeof data.connectionEnc === "string" ? data.connectionEnc : undefined,
    schemaVersion:
      typeof data.schemaVersion === "string" ? data.schemaVersion : undefined,
    schemaDoc: typeof data.schemaDoc === "string" ? data.schemaDoc : undefined,
    createdAt: toIsoDate(data.createdAt),
    updatedAt: toIsoDate(data.updatedAt),
  };
}

class SqliteDataSourceRepository implements DataSourceRepository {
  async list() {
    const items = await documents.list(COLLECTION);

    return items
      .map(normalizeDataSource)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async get(id: string) {
    const data = await documents.get(COLLECTION, id);

    return data ? normalizeDataSource(data) : null;
  }

  async create(input: DataSourceCreateInput) {
    const timestamp = nowIso();
    const id = createId("ds");

    await documents.put(COLLECTION, id, {
      name: input.name,
      type: input.type,
      connectionEnc: encryptConnectionUrlForStorage(input.connectionUrl.trim()),
      schemaVersion: input.schemaVersion || undefined,
      schemaDoc: input.schemaDoc || undefined,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    return (await this.get(id))!;
  }

  async update(id: string, input: DataSourceUpdateInput) {
    const existing = await this.get(id);

    if (!existing) {
      throw notFound("Fonte de dados nao encontrada.");
    }

    await documents.put(COLLECTION, id, {
      name: input.name,
      type: input.type,
      connectionEnc: mergeStoredConnectionEncOnUpdate(existing, input),
      schemaVersion: input.schemaVersion || undefined,
      schemaDoc: input.schemaDoc || undefined,
      createdAt: existing.createdAt,
      updatedAt: nowIso(),
    });

    return (await this.get(id))!;
  }

  async delete(id: string) {
    await documents.remove(COLLECTION, id);
  }
}

export function getDataSourceRepository(): DataSourceRepository {
  return new SqliteDataSourceRepository();
}
