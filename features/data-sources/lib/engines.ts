import type { DataSourceType } from "@/features/data-sources/types";

/** Metadados dos motores — sem dependências de servidor, usável em componentes de cliente. */
export type EngineInfo = {
  label: string;
  protocols: string[];
  placeholder: string;
  /** Dialeto que a IA deve usar. */
  aiDialect: string;
};

export const ENGINES: Record<DataSourceType, EngineInfo> = {
  postgres: {
    label: "PostgreSQL",
    protocols: ["postgres:", "postgresql:"],
    placeholder: "postgres://usuario:senha@host:5432/base",
    aiDialect: "PostgreSQL",
  },
  mysql: {
    label: "MySQL / MariaDB",
    protocols: ["mysql:", "mysql2:", "mariadb:"],
    placeholder: "mysql://usuario:senha@host:3306/base",
    aiDialect: "MySQL",
  },
  mssql: {
    label: "SQL Server",
    protocols: ["sqlserver:", "mssql:"],
    placeholder:
      "sqlserver://usuario:senha@host:1433/base?encrypt=true&trustServerCertificate=false",
    aiDialect: "T-SQL (SQL Server)",
  },
};

export const DATA_SOURCE_TYPES = Object.keys(ENGINES) as DataSourceType[];

/** Provedores compatíveis: escolhem o motor e mostram o exemplo certo de URL. */
export type ProviderPreset = {
  id: string;
  label: string;
  type: DataSourceType;
  placeholder: string;
  hint?: string;
};

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: "postgres",
    label: "PostgreSQL",
    type: "postgres",
    placeholder: ENGINES.postgres.placeholder,
  },
  {
    id: "supabase",
    label: "Supabase",
    type: "postgres",
    placeholder:
      "postgres://postgres.<ref>:senha@aws-0-<regiao>.pooler.supabase.com:6543/postgres",
    hint: "Use a string do pooler e, de preferência, um usuário somente leitura.",
  },
  {
    id: "neon",
    label: "Neon",
    type: "postgres",
    placeholder:
      "postgres://usuario:senha@ep-xxxx.<regiao>.aws.neon.tech/base?sslmode=require",
  },
  {
    id: "cockroach",
    label: "CockroachDB",
    type: "postgres",
    placeholder:
      "postgres://usuario:senha@<cluster>.cockroachlabs.cloud:26257/base?sslmode=verify-full",
  },
  {
    id: "redshift",
    label: "Amazon Redshift",
    type: "postgres",
    placeholder:
      "postgres://usuario:senha@<cluster>.redshift.amazonaws.com:5439/base",
  },
  {
    id: "mysql",
    label: "MySQL",
    type: "mysql",
    placeholder: ENGINES.mysql.placeholder,
  },
  {
    id: "mariadb",
    label: "MariaDB",
    type: "mysql",
    placeholder: "mysql://usuario:senha@host:3306/base",
  },
  {
    id: "tidb",
    label: "TiDB",
    type: "mysql",
    placeholder: "mysql://usuario:senha@gateway.tidbcloud.com:4000/base",
  },
  {
    id: "aurora",
    label: "Amazon Aurora (MySQL)",
    type: "mysql",
    placeholder:
      "mysql://usuario:senha@<cluster>.cluster-xxxx.<regiao>.rds.amazonaws.com:3306/base",
  },
  {
    id: "mssql",
    label: "SQL Server",
    type: "mssql",
    placeholder: ENGINES.mssql.placeholder,
    hint: "SQL Server não tem transação somente leitura: use um login com permissão apenas de SELECT.",
  },
  {
    id: "azuresql",
    label: "Azure SQL",
    type: "mssql",
    placeholder:
      "sqlserver://usuario:senha@<servidor>.database.windows.net:1433/base?encrypt=true",
  },
];

export function engineLabel(type: DataSourceType) {
  return ENGINES[type].label;
}

export function normalizeDataSourceType(value: unknown): DataSourceType {
  return value === "mysql" || value === "mssql" ? value : "postgres";
}
