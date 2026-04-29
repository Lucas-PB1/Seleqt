export type DataSourceType = "postgres";

export type DataSource = {
  id: string;
  name: string;
  type: DataSourceType;
  connectionRef: string;
  schemaVersion?: string;
  schemaDoc?: string;
  createdAt: string;
  updatedAt: string;
};

export type DataSourceSafe = Omit<DataSource, "connectionRef"> & {
  connectionRef: string;
};

export type DataSourceInput = {
  name: string;
  type: DataSourceType;
  connectionRef: string;
  schemaVersion?: string;
  schemaDoc?: string;
};
