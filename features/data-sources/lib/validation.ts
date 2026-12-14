import { z } from "zod";

import {
  DATA_SOURCE_TYPES,
  ENGINES,
} from "@/features/data-sources/lib/engines";
import type { DataSourceType } from "@/features/data-sources/types";

const nameSchema = z.string().trim().min(2, "Informe um nome.").max(120);

export const dataSourceTypeSchema = z.enum(
  DATA_SOURCE_TYPES as [DataSourceType, ...DataSourceType[]],
);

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

  const engine = ENGINES[type];

  return engine.protocols.includes(parsed.protocol)
    ? null
    : `Use uma URL ${engine.label} iniciada por ${engine.protocols[0]}//.`;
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
