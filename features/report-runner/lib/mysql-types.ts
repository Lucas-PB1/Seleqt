const MYSQL_TYPE_NAMES: Record<number, string> = {
  0: "decimal",
  1: "tinyint",
  2: "smallint",
  3: "int",
  4: "float",
  5: "double",
  6: "null",
  7: "timestamp",
  8: "bigint",
  9: "mediumint",
  10: "date",
  11: "time",
  12: "datetime",
  13: "year",
  14: "date",
  15: "varchar",
  16: "bit",
  245: "json",
  246: "decimal",
  247: "enum",
  248: "set",
  249: "tinyblob",
  250: "mediumblob",
  251: "longblob",
  252: "blob",
  253: "var_string",
  254: "string",
  255: "geometry",
};

export function mysqlTypeName(typeId: number | undefined) {
  if (typeId === undefined) {
    return "unknown";
  }

  return MYSQL_TYPE_NAMES[typeId] ?? `mysql_type_${typeId}`;
}
