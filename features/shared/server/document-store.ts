/** Contrato comum dos drivers de armazenamento (SQLite e Postgres). */
export type Doc = Record<string, unknown>;

export type StoredDoc = Doc & { id: string };

export type DocumentStore = {
  get(collection: string, id: string): Promise<StoredDoc | null>;
  list(collection: string): Promise<StoredDoc[]>;
  findOne(
    collection: string,
    field: string,
    value: string,
  ): Promise<StoredDoc | null>;
  count(collection: string): Promise<number>;
  put(collection: string, id: string, data: Doc): Promise<void>;
  remove(collection: string, id: string): Promise<void>;
  /** Remove registros de log mais antigos que `days`. */
  pruneOlderThan(collection: string, days: number): Promise<void>;
  /** Verifica se o armazenamento responde (healthcheck). */
  ping(): Promise<void>;
  close(): Promise<void>;
};

const FIELD_PATTERN = /^[a-zA-Z][a-zA-Z0-9]*$/;

/** O nome do campo entra no SQL (para casar com os índices), então é validado. */
export function assertSafeField(field: string) {
  if (!FIELD_PATTERN.test(field)) {
    throw new Error("Campo invalido.");
  }
}

export function cutoffIso(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}
