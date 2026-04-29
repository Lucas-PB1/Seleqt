export type DataSourceType = "postgres";

export type DataSource = {
  id: string;
  name: string;
  type: DataSourceType;
  /** AES-GCM; obrigatoria para conectar. */
  postgresConnectionEnc?: string;
  schemaVersion?: string;
  schemaDoc?: string;
  createdAt: string;
  updatedAt: string;
};

/** Lista admin: sem segredo; indica se ha URL guardada. */
export type DataSourceAdminListItem = Omit<
  DataSource,
  "postgresConnectionEnc"
> & {
  hasStoredPostgresUrl: boolean;
};

export type DataSourceSafe = Omit<DataSource, "postgresConnectionEnc">;

export type DataSourceCreateInput = {
  name: string;
  type: DataSourceType;
  postgresConnectionUrl: string;
  schemaVersion?: string;
  schemaDoc?: string;
};

export type DataSourceUpdateInput = {
  name: string;
  type: DataSourceType;
  postgresConnectionUrl?: string;
  clearStoredPostgresConnection?: boolean;
  schemaVersion?: string;
  schemaDoc?: string;
};
