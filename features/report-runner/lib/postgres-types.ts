const POSTGRES_TYPES: Record<number, string> = {
  16: "BOOL",
  20: "INT8",
  21: "INT2",
  23: "INT4",
  25: "TEXT",
  700: "FLOAT4",
  701: "FLOAT8",
  1043: "VARCHAR",
  1082: "DATE",
  1114: "TIMESTAMP",
  1184: "TIMESTAMPTZ",
  1700: "NUMERIC",
  114: "JSON",
  3802: "JSONB",
};

export function postgresTypeName(typeId: number) {
  return POSTGRES_TYPES[typeId] ?? `OID_${typeId}`;
}
