import "server-only";

import type {
  DataSource,
  DataSourceCreateInput,
  DataSourceUpdateInput,
} from "@/features/data-sources/types";
import { notFound } from "@/features/shared/lib/app-error";
import { nowIso, toIsoDate } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { encryptPostgresUrlForStorage } from "@/features/shared/server/postgres-url-crypto";
import { getOptionalFirestore } from "@/features/shared/server/firebase-admin";

export type DataSourceRepository = {
  list(): Promise<DataSource[]>;
  get(id: string): Promise<DataSource | null>;
  create(input: DataSourceCreateInput): Promise<DataSource>;
  update(id: string, input: DataSourceUpdateInput): Promise<DataSource>;
  delete(id: string): Promise<void>;
};

const memoryDataSources = new Map<string, DataSource>();

function mergeStoredPostgresEncOnUpdate(
  existing: DataSource,
  input: DataSourceUpdateInput,
): string | undefined {
  if (input.clearStoredPostgresConnection) {
    return undefined;
  }

  if (input.postgresConnectionUrl?.trim()) {
    return encryptPostgresUrlForStorage(input.postgresConnectionUrl.trim());
  }

  return existing.postgresConnectionEnc;
}

function normalizeDataSource(
  id: string,
  data: Record<string, unknown>,
): DataSource {
  return {
    id,
    name: String(data.name ?? ""),
    type: "postgres",
    postgresConnectionEnc:
      typeof data.postgresConnectionEnc === "string"
        ? data.postgresConnectionEnc
        : undefined,
    schemaVersion:
      typeof data.schemaVersion === "string" ? data.schemaVersion : undefined,
    schemaDoc: typeof data.schemaDoc === "string" ? data.schemaDoc : undefined,
    createdAt: toIsoDate(data.createdAt),
    updatedAt: toIsoDate(data.updatedAt),
  };
}

class MemoryDataSourceRepository implements DataSourceRepository {
  async list() {
    return [...memoryDataSources.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }

  async get(id: string) {
    return memoryDataSources.get(id) ?? null;
  }

  async create(input: DataSourceCreateInput) {
    const timestamp = nowIso();
    const enc = encryptPostgresUrlForStorage(input.postgresConnectionUrl.trim());
    const dataSource: DataSource = {
      id: createId("ds"),
      name: input.name,
      type: "postgres",
      postgresConnectionEnc: enc,
      schemaVersion: input.schemaVersion || undefined,
      schemaDoc: input.schemaDoc || undefined,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    memoryDataSources.set(dataSource.id, dataSource);
    return dataSource;
  }

  async update(id: string, input: DataSourceUpdateInput) {
    const existing = memoryDataSources.get(id);

    if (!existing) {
      throw notFound("Fonte de dados nao encontrada.");
    }

    const timestamp = nowIso();
    const storedEnc = mergeStoredPostgresEncOnUpdate(existing, input);
    const dataSource: DataSource = {
      ...existing,
      name: input.name,
      postgresConnectionEnc: storedEnc,
      schemaVersion: input.schemaVersion || undefined,
      schemaDoc: input.schemaDoc || undefined,
      updatedAt: timestamp,
    };

    memoryDataSources.set(id, dataSource);
    return dataSource;
  }

  async delete(id: string) {
    memoryDataSources.delete(id);
  }
}

class FirestoreDataSourceRepository implements DataSourceRepository {
  constructor(
    private readonly firestore: NonNullable<
      ReturnType<typeof getOptionalFirestore>
    >,
  ) {}

  async list() {
    const snapshot = await this.firestore
      .collection("dataSources")
      .orderBy("name")
      .get();

    return snapshot.docs.map((doc) => normalizeDataSource(doc.id, doc.data()));
  }

  async get(id: string) {
    const snapshot = await this.firestore
      .collection("dataSources")
      .doc(id)
      .get();

    if (!snapshot.exists) {
      return null;
    }

    return normalizeDataSource(snapshot.id, snapshot.data() ?? {});
  }

  async create(input: DataSourceCreateInput) {
    const timestamp = nowIso();
    const ref = this.firestore.collection("dataSources").doc();
    const enc = encryptPostgresUrlForStorage(input.postgresConnectionUrl.trim());
    const data = {
      name: input.name,
      type: "postgres" as const,
      postgresConnectionEnc: enc,
      schemaVersion: input.schemaVersion || null,
      schemaDoc: input.schemaDoc || null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    await ref.set(data);

    return (await this.get(ref.id))!;
  }

  async update(id: string, input: DataSourceUpdateInput) {
    const existing = await this.get(id);

    if (!existing) {
      throw notFound("Fonte de dados nao encontrada.");
    }

    const storedEnc = mergeStoredPostgresEncOnUpdate(existing, input);
    const data = {
      name: input.name,
      postgresConnectionEnc: storedEnc ?? null,
      schemaVersion: input.schemaVersion || null,
      schemaDoc: input.schemaDoc || null,
      updatedAt: nowIso(),
    };

    await this.firestore.collection("dataSources").doc(id).set(data, {
      merge: true,
    });

    return (await this.get(id))!;
  }

  async delete(id: string) {
    await this.firestore.collection("dataSources").doc(id).delete();
  }
}

export function getDataSourceRepository(): DataSourceRepository {
  const firestore = getOptionalFirestore();

  if (firestore) {
    return new FirestoreDataSourceRepository(firestore);
  }

  return new MemoryDataSourceRepository();
}
