export type PageInfo = {
  page: number;
  pageSize: number;
  maxRows: number;
  returnedRows: number;
  hasMore: boolean;
};

export type MutationState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
};
