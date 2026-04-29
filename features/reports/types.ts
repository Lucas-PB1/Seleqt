import type { ColumnSemantic } from "@/features/report-runner/types";

export type ReportStatus = "draft" | "published";
export type PublicAccess = "open" | "token";
export type ParameterType = "text" | "number" | "date" | "boolean";

export type ReportParameterDefinition = {
  name: string;
  type: ParameterType;
  label?: string;
  required: boolean;
  defaultValue?: string;
};

export type ReportColumnPresentation = {
  semantic?: ColumnSemantic;
  headerLabel?: string;
  format?: string;
};

export type Report = {
  id: string;
  name: string;
  description?: string;
  dataSourceId: string;
  sql: string;
  parameterDefinitions: ReportParameterDefinition[];
  status: ReportStatus;
  publicEnabled: boolean;
  publicSlug?: string;
  publicAccess: PublicAccess;
  publicTokenHash?: string;
  defaultTimezone?: string;
  columnPresentation?: Record<string, ReportColumnPresentation>;
  createdAt: string;
  updatedAt: string;
};

export type ReportInput = {
  name: string;
  description?: string;
  dataSourceId: string;
  sql: string;
  parameterDefinitions: ReportParameterDefinition[];
  status: ReportStatus;
  publicEnabled: boolean;
  publicSlug?: string;
  publicAccess: PublicAccess;
  publicTokenHash?: string;
  defaultTimezone?: string;
  columnPresentation?: Record<string, ReportColumnPresentation>;
};
