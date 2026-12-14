import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import "server-only";

/**
 * Armazenamento da aplicação em SQLite (arquivo único, sem serviço externo).
 *
 * - `DATABASE_PATH`: caminho do arquivo (padrão `./data/app.db`); `:memory:` nos testes.
 * - Guardamos documentos JSON por coleção; slug e e-mail têm índice único.
 */
export type Doc = Record<string, unknown>;

type Root = { __appDatabase?: DatabaseSync };

const SCHEMA = `
  create table if not exists docs (
    collection text not null,
    id text not null,
    data text not null,
    primary key (collection, id)
  ) without rowid;
  create unique index if not exists docs_user_email
    on docs (json_extract(data, '$.email'))
    where collection = 'users';
  create unique index if not exists docs_report_slug
    on docs (json_extract(data, '$.publicSlug'))
    where collection = 'reports' and json_extract(data, '$.publicSlug') is not null;
  create index if not exists docs_created
    on docs (collection, json_extract(data, '$.createdAt'));
`;

function open() {
  const path = process.env.DATABASE_PATH?.trim() || "./data/app.db";

  if (path !== ":memory:") {
    mkdirSync(dirname(resolve(path)), { recursive: true });
  }

  const database = new DatabaseSync(path);
  database.exec("pragma journal_mode = wal; pragma foreign_keys = on;");
  database.exec(SCHEMA);

  return database;
}

/** Uma conexão por processo (compartilhada entre rotas e recarregamentos em dev). */
export function getDatabase(): DatabaseSync {
  const root = globalThis as unknown as Root;
  root.__appDatabase ??= open();

  return root.__appDatabase;
}

/** Só para testes: descarta a conexão atual. */
export function resetDatabaseForTests() {
  const root = globalThis as unknown as Root;
  root.__appDatabase?.close();
  root.__appDatabase = undefined;
}

function parse(row: unknown): Doc {
  return JSON.parse((row as { data: string }).data) as Doc;
}

export const documents = {
  get(collection: string, id: string): (Doc & { id: string }) | null {
    const row = getDatabase()
      .prepare("select data from docs where collection = ? and id = ?")
      .get(collection, id);

    return row ? { ...parse(row), id } : null;
  },

  list(collection: string): Array<Doc & { id: string }> {
    return getDatabase()
      .prepare("select id, data from docs where collection = ?")
      .all(collection)
      .map((row) => ({ ...parse(row), id: (row as { id: string }).id }));
  },

  findOne(
    collection: string,
    field: string,
    value: string,
  ): (Doc & { id: string }) | null {
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(field)) {
      throw new Error("Campo invalido.");
    }

    const row = getDatabase()
      .prepare(
        `select id, data from docs where collection = ? and json_extract(data, '$.${field}') = ? limit 1`,
      )
      .get(collection, value) as { id: string; data: string } | undefined;

    return row ? { ...parse(row), id: row.id } : null;
  },

  count(collection: string): number {
    const row = getDatabase()
      .prepare("select count(*) as total from docs where collection = ?")
      .get(collection) as { total: number };

    return row.total;
  },

  put(collection: string, id: string, data: Doc) {
    const { id: _ignored, ...rest } = data;
    void _ignored;

    getDatabase()
      .prepare(
        "insert into docs (collection, id, data) values (?, ?, ?) on conflict (collection, id) do update set data = excluded.data",
      )
      .run(collection, id, JSON.stringify(rest));
  },

  remove(collection: string, id: string) {
    getDatabase()
      .prepare("delete from docs where collection = ? and id = ?")
      .run(collection, id);
  },

  /** Remove registros de log mais antigos que `days` (chamado de vez em quando). */
  pruneOlderThan(collection: string, days: number) {
    const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();

    getDatabase()
      .prepare(
        "delete from docs where collection = ? and json_extract(data, '$.createdAt') < ?",
      )
      .run(collection, cutoff);
  },
};
