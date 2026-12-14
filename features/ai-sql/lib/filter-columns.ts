import type {
  ParameterType,
  ReportParameterDefinition,
} from "@/features/reports/types";

export type SchemaColumnPick = {
  tableSchema: string;
  tableName: string;
  columnName: string;
  dataType: string;
};

export type WireFilterColumnPayload = SchemaColumnPick & {
  paramName: string;
  parameterType: ParameterType;
};

export function columnKey(column: SchemaColumnPick): string {
  return `${column.tableSchema}.${column.tableName}.${column.columnName}`;
}

export function mapDataTypeToParameterType(dataType: string): ParameterType {
  const lower = dataType.toLowerCase();

  if (
    lower.includes("timestamp") ||
    lower === "date" ||
    lower === "time" ||
    lower.includes("time")
  ) {
    return "date";
  }

  if (
    lower.includes("int") ||
    lower === "numeric" ||
    lower === "decimal" ||
    lower.includes("double") ||
    lower.includes("real") ||
    lower === "float4" ||
    lower === "float8" ||
    lower === "money" ||
    lower === "smallserial" ||
    lower === "serial" ||
    lower === "bigserial"
  ) {
    return "number";
  }

  if (lower === "boolean") {
    return "boolean";
  }

  return "text";
}

/** Gera nome de parâmetro único e válido para :placeholder */
export function assignUniqueParamNames(
  picks: SchemaColumnPick[],
): WireFilterColumnPayload[] {
  const used = new Set<string>();
  const result: WireFilterColumnPayload[] = [];

  for (const pick of picks) {
    const base = `${pick.tableName}_${pick.columnName}`
      .replace(/[^a-zA-Z0-9_]/g, "_")
      .replace(/_+/g, "_");

    let paramName = /^[a-zA-Z_]/.test(base) ? base : `f_${base}`;
    let suffix = 2;

    while (used.has(paramName)) {
      paramName = `${base}_${suffix}`;
      suffix += 1;
    }

    used.add(paramName);

    result.push({
      ...pick,
      paramName,
      parameterType: mapDataTypeToParameterType(pick.dataType),
    });
  }

  return result;
}

export function parameterDefinitionsFromWireColumns(
  payloads: WireFilterColumnPayload[],
): ReportParameterDefinition[] {
  return payloads.map((payload) => ({
    name: payload.paramName,
    type: payload.parameterType,
    label: `${payload.tableName}.${payload.columnName}`,
    required: false,
  }));
}
