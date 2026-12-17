import { Pool } from "pg";

import {
  type Doc,
  type DocumentStore,
  type StoredDoc,
  assertSafeField,
  cutoffIso,
} from "./document-store";

/**
 * Armazenamento em PostgreSQL (opcional, ativado por `DATABASE_URL`).
 * Necessário em hospedagens sem disco persistente, como a Vercel.
 * Mesmo modelo do SQLite: uma tabela `docs` com um documento JSON por linha.
 */
const SCHEMA = [
  `create table if not exists docs (
    collection text not null,
    id text not null,
    data jsonb not null,
    primary key (collection, id)
  )`,
  `create unique index if not exists docs_user_email
    on docs ((data->>'email'))
    where collection = 'users'`,
  `create unique index if not exists docs_report_slug
    on docs ((data->>'publicSlug'))
    where collection = 'reports' and data->>'publicSlug' is not null`,
  `create index if not exists docs_created
    on docs (collection, (data->>'createdAt'))`,
];

/** Evita corrida entre instâncias que sobem juntas e criam o schema ao mesmo tempo. */
const SCHEMA_LOCK = 727_274;

function poolSize() {
  const configured = Number(process.env.DATABASE_POOL_MAX);

  if (Number.isInteger(configured) && configured > 0) {
    return configured;
  }

  /** Serverless: cada instância é efêmera, então um pool pequeno basta. */
  return process.env.VERCEL ? 1 : 5;
}

/**
 * O `pg` trata `sslmode=prefer|require|verify-ca` como `verify-full` e avisa que
 * isso muda na v9. Tornamos o comportamento atual explícito (sem mudar nada na
 * prática) para silenciar o aviso. Quem usa `uselibpqcompat` fica como está.
 */
export function normalizeConnectionString(raw: string) {
  if (/[?&]uselibpqcompat=/.test(raw)) {
    return raw;
  }

  return raw.replace(
    /([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/,
    "$1verify-full",
  );
}

function toDoc(row: { id: string; data: Doc }): StoredDoc {
  return { ...row.data, id: row.id };
}

export function createPostgresStore(connectionString: string): DocumentStore {
  const pool = new Pool({
    connectionString: normalizeConnectionString(connectionString),
    max: poolSize(),
  });
  let ready: Promise<void> | undefined;

  function ensureSchema() {
    ready ??= (async () => {
      const client = await pool.connect();

      try {
        await client.query("begin");
        await client.query("select pg_advisory_xact_lock($1)", [SCHEMA_LOCK]);

        for (const statement of SCHEMA) {
          await client.query(statement);
        }

        await client.query("commit");
      } catch (error) {
        await client.query("rollback").catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    })().catch((error) => {
      /** Permite tentar de novo na próxima requisição. */
      ready = undefined;
      throw error;
    });

    return ready;
  }

  async function query<T extends object>(text: string, values: unknown[]) {
    await ensureSchema();

    return (await pool.query<T>(text, values)).rows;
  }

  return {
    async get(collection, id) {
      const [row] = await query<{ id: string; data: Doc }>(
        "select id, data from docs where collection = $1 and id = $2",
        [collection, id],
      );

      return row ? toDoc(row) : null;
    },

    async list(collection) {
      const rows = await query<{ id: string; data: Doc }>(
        "select id, data from docs where collection = $1",
        [collection],
      );

      return rows.map(toDoc);
    },

    async findOne(collection, field, value) {
      assertSafeField(field);

      const [row] = await query<{ id: string; data: Doc }>(
        `select id, data from docs where collection = $1 and data->>'${field}' = $2 limit 1`,
        [collection, value],
      );

      return row ? toDoc(row) : null;
    },

    async count(collection) {
      const [row] = await query<{ total: string }>(
        "select count(*) as total from docs where collection = $1",
        [collection],
      );

      return Number(row.total);
    },

    async put(collection, id, data) {
      const { id: _ignored, ...rest } = data;
      void _ignored;

      await query(
        "insert into docs (collection, id, data) values ($1, $2, $3::jsonb) on conflict (collection, id) do update set data = excluded.data",
        [collection, id, JSON.stringify(rest)],
      );
    },

    async remove(collection, id) {
      await query("delete from docs where collection = $1 and id = $2", [
        collection,
        id,
      ]);
    },

    async pruneOlderThan(collection, days) {
      await query(
        "delete from docs where collection = $1 and data->>'createdAt' < $2",
        [collection, cutoffIso(days)],
      );
    },

    async ping() {
      await query("select 1", []);
    },

    async close() {
      await pool.end();
    },
  };
}
