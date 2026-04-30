import type { PageInfo } from "@/features/shared/types";

export type ColumnSemantic =
  | "text"
  | "integer"
  | "decimal"
  | "date"
  | "datetime"
  | "boolean"
  | "json"
  | "id";

export type ReportColumn = {
  name: string;
  label?: string;
  dbType: string;
  semantic: ColumnSemantic;
  nullable: boolean;
  format?: string;
};

export type ReportQueryResult = {
  columns: ReportColumn[];
  rows: Record<string, unknown>[];
  pageInfo: PageInfo;
};

export type ReportParameterValues = Record<string, unknown>;
