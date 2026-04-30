import { z } from "zod";

import type { DataSourceType } from "@/features/data-sources/types";

const nameSchema = z.string().trim().min(2, "Informe um nome.").max(120);

export const dataSourceTypeSchema = z.enum(["postgres", "mysql"]);

export const connectionUrlSchema = z
  .string()
  .trim()
  .min(8, "Informe a URL de conexão completa.")
  .max(2000);

/** Nome legado exportado para chamadas que ainda validam URLs Postgres. */
export const postgresUrlSchema = connectionUrlSchema;

const schemaOptional = z.string().trim().max(80).optional().or(z.literal(""));
const docOptional = z.string().trim().max(80_000).optional().or(z.literal(""));

export function validateConnectionUrlForType(
  type: DataSourceType,
  value: string,
): string | null {
  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch {
    return "URL de conexão inválida.";
  }

  if (type === "postgres") {
    return parsed.protocol === "postgres:" || parsed.protocol === "postgresql:"
      ? null
      : "Use uma URL Postgres iniciada por postgres:// ou postgresql://.";
  }

  return parsed.protocol === "mysql:" || parsed.protocol === "mysql2:"
    ? null
    : "Use uma URL MySQL iniciada por mysql://.";
}

export const dataSourceCreateSchema = z
  .object({
    name: nameSchema,
    type: dataSourceTypeSchema,
    connectionUrl: connectionUrlSchema,
    schemaVersion: schemaOptional,
    schemaDoc: docOptional,
  })
  .superRefine((data, ctx) => {
    const issue = validateConnectionUrlForType(data.type, data.connectionUrl);

    if (issue) {
      ctx.addIssue({
        code: "custom",
        message: issue,
        path: ["connectionUrl"],
      });
    }
  });

export const dataSourceUpdateSchema = z
  .object({
    name: nameSchema,
    type: dataSourceTypeSchema,
    connectionUrl: z.string().trim().max(2000).optional().or(z.literal("")),
    clearStoredConnection: z.boolean().optional(),
    schemaVersion: schemaOptional,
    schemaDoc: docOptional,
  })
  .superRefine((data, ctx) => {
    if (!data.connectionUrl) {
      return;
    }

    const issue = validateConnectionUrlForType(data.type, data.connectionUrl);

    if (issue) {
      ctx.addIssue({
        code: "custom",
        message: issue,
        path: ["connectionUrl"],
      });
    }
  });

export type DataSourceCreateSchema = z.infer<typeof dataSourceCreateSchema>;
export type DataSourceUpdateSchema = z.infer<typeof dataSourceUpdateSchema>;
