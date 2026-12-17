import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

import {
  type Doc,
  type DocumentStore,
  type StoredDoc,
  assertSafeField,
  cutoffIso,
} from "./document-store";

/**
 * Armazenamento em SQLite (arquivo único, sem serviço externo).
 * Padrão para quem hospeda em um container com volume.
 */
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

function parse(row: unknown): Doc {
  return JSON.parse((row as { data: string }).data) as Doc;
}

export function createSqliteStore(path: string): DocumentStore {
  if (path !== ":memory:") {
    mkdirSync(dirname(resolve(path)), { recursive: true });
  }

  const db = new DatabaseSync(path);

  db.exec("pragma journal_mode = wal; pragma foreign_keys = on;");
  db.exec(SCHEMA);

  return {
    async get(collection, id) {
      const row = db
        .prepare("select data from docs where collection = ? and id = ?")
        .get(collection, id);

      return row ? { ...parse(row), id } : null;
    },

    async list(collection) {
      return db
        .prepare("select id, data from docs where collection = ?")
        .all(collection)
        .map((row): StoredDoc => ({
          ...parse(row),
          id: (row as { id: string }).id,
        }));
    },

    async findOne(collection, field, value) {
      assertSafeField(field);

      const row = db
        .prepare(
          `select id, data from docs where collection = ? and json_extract(data, '$.${field}') = ? limit 1`,
        )
        .get(collection, value) as { id: string; data: string } | undefined;

      return row ? { ...parse(row), id: row.id } : null;
    },

    async count(collection) {
      const row = db
        .prepare("select count(*) as total from docs where collection = ?")
        .get(collection) as { total: number };

      return row.total;
    },

    async put(collection, id, data) {
      const { id: _ignored, ...rest } = data;
      void _ignored;

      db.prepare(
        "insert into docs (collection, id, data) values (?, ?, ?) on conflict (collection, id) do update set data = excluded.data",
      ).run(collection, id, JSON.stringify(rest));
    },

    async remove(collection, id) {
      db.prepare("delete from docs where collection = ? and id = ?").run(
        collection,
        id,
      );
    },

    async pruneOlderThan(collection, days) {
      db.prepare(
        "delete from docs where collection = ? and json_extract(data, '$.createdAt') < ?",
      ).run(collection, cutoffIso(days));
    },

    async ping() {
      db.prepare("select 1").get();
    },

    async close() {
      db.close();
    },
  };
}
