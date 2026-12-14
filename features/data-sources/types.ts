export type DataSourceType = "postgres" | "mysql" | "mssql";

export type DataSource = {
  id: string;
  name: string;
  type: DataSourceType;
  /** AES-GCM; obrigatoria para conectar. */
  connectionEnc?: string;
  /** Campo legado de fontes Postgres já gravadas. */
  postgresConnectionEnc?: string;
  schemaVersion?: string;
  schemaDoc?: string;
  createdAt: string;
  updatedAt: string;
};

/** Lista admin: sem segredo; indica se ha URL guardada. */
export type DataSourceAdminListItem = Omit<
  DataSource,
  "connectionEnc" | "postgresConnectionEnc"
> & {
  hasStoredConnection: boolean;
  /** Compatibilidade com telas/testes antigos. */
  hasStoredPostgresUrl: boolean;
};

export type DataSourceSafe = Omit<
  DataSource,
  "connectionEnc" | "postgresConnectionEnc"
>;

export type DataSourceCreateInput = {
  name: string;
  type: DataSourceType;
  connectionUrl: string;
  schemaVersion?: string;
  schemaDoc?: string;
};

export type DataSourceUpdateInput = {
  name: string;
  type: DataSourceType;
  connectionUrl?: string;
  clearStoredConnection?: boolean;
  schemaVersion?: string;
  schemaDoc?: string;
};
