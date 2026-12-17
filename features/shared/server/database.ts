import "server-only";

import type { DocumentStore } from "./document-store";
import { createPostgresStore } from "./postgres-store";
import { createSqliteStore } from "./sqlite-store";

export type { Doc } from "./document-store";

/**
 * Armazenamento da aplicação (fontes, relatórios, usuários e logs).
 *
 * - `DATABASE_URL` (postgres://…): usa PostgreSQL. Necessário na Vercel e em
 *   qualquer hospedagem sem disco persistente.
 * - Sem `DATABASE_URL`: SQLite em `DATABASE_PATH` (padrão `./data/app.db`;
 *   `:memory:` nos testes). Ideal para um único container com volume.
 *
 * Guardamos documentos JSON por coleção; slug e e-mail têm índice único.
 */
type Root = { __appStore?: DocumentStore };

function open(): DocumentStore {
  const url = process.env.DATABASE_URL?.trim();

  if (url) {
    return createPostgresStore(url);
  }

  return createSqliteStore(
    process.env.DATABASE_PATH?.trim() || "./data/app.db",
  );
}

/** Uma conexão por processo (compartilhada entre rotas e recarregamentos em dev). */
export function getStore(): DocumentStore {
  const root = globalThis as unknown as Root;
  root.__appStore ??= open();

  return root.__appStore;
}

export const documents: Omit<DocumentStore, "close" | "ping"> = {
  get: (collection, id) => getStore().get(collection, id),
  list: (collection) => getStore().list(collection),
  findOne: (collection, field, value) =>
    getStore().findOne(collection, field, value),
  count: (collection) => getStore().count(collection),
  put: (collection, id, data) => getStore().put(collection, id, data),
  remove: (collection, id) => getStore().remove(collection, id),
  pruneOlderThan: (collection, days) =>
    getStore().pruneOlderThan(collection, days),
};

export function pingDatabase() {
  return getStore().ping();
}

/** Só para testes: descarta a conexão atual. */
export async function resetDatabaseForTests() {
  const root = globalThis as unknown as Root;
  const store = root.__appStore;

  root.__appStore = undefined;
  await store?.close();
}
