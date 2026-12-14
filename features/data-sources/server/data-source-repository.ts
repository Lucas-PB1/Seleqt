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
import { sharedMemoryMap } from "@/features/shared/server/memory-store";
import { getOptionalFirestore } from "@/features/shared/server/firebase-admin";
import { encryptConnectionUrlForStorage } from "@/features/shared/server/postgres-url-crypto";

export type DataSourceRepository = {
  list(): Promise<DataSource[]>;
  get(id: string): Promise<DataSource | null>;
  create(input: DataSourceCreateInput): Promise<DataSource>;
  update(id: string, input: DataSourceUpdateInput): Promise<DataSource>;
  delete(id: string): Promise<void>;
};

const memoryDataSources = sharedMemoryMap<DataSource>("dataSources");

function getStoredConnectionEnc(data: Record<string, unknown>) {
  if (typeof data.connectionEnc === "string") {
    return data.connectionEnc;
  }

  if (typeof data.postgresConnectionEnc === "string") {
    return data.postgresConnectionEnc;
  }

  return undefined;
}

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

  return existing.connectionEnc ?? existing.postgresConnectionEnc;
}

function normalizeDataSource(
  id: string,
  data: Record<string, unknown>,
): DataSource {
  return {
    id,
    name: String(data.name ?? ""),
    type: normalizeDataSourceType(data.type),
    connectionEnc: getStoredConnectionEnc(data),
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
    const enc = encryptConnectionUrlForStorage(input.connectionUrl.trim());
    const dataSource: DataSource = {
      id: createId("ds"),
      name: input.name,
      type: input.type,
      connectionEnc: enc,
      postgresConnectionEnc: input.type === "postgres" ? enc : undefined,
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
    const storedEnc = mergeStoredConnectionEncOnUpdate(existing, input);
    const dataSource: DataSource = {
      ...existing,
      name: input.name,
      type: input.type,
      connectionEnc: storedEnc,
      postgresConnectionEnc: input.type === "postgres" ? storedEnc : undefined,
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
    const enc = encryptConnectionUrlForStorage(input.connectionUrl.trim());
    const data = {
      name: input.name,
      type: input.type,
      connectionEnc: enc,
      postgresConnectionEnc: input.type === "postgres" ? enc : null,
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

    const storedEnc = mergeStoredConnectionEncOnUpdate(existing, input);
    const data = {
      name: input.name,
      type: input.type,
      connectionEnc: storedEnc ?? null,
      postgresConnectionEnc:
        input.type === "postgres" ? (storedEnc ?? null) : null,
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
