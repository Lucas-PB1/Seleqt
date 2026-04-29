import { z } from "zod";

const nameSchema = z.string().trim().min(2, "Informe um nome.").max(120);

export const postgresUrlSchema = z
  .string()
  .trim()
  .min(12, "Informe a URL Postgres completa.")
  .max(2000);

const schemaOptional = z.string().trim().max(80).optional().or(z.literal(""));
const docOptional = z.string().trim().max(80_000).optional().or(z.literal(""));

export const dataSourceCreateSchema = z.object({
  name: nameSchema,
  type: z.literal("postgres"),
  postgresConnectionUrl: postgresUrlSchema,
  schemaVersion: schemaOptional,
  schemaDoc: docOptional,
});

export const dataSourceUpdateSchema = z.object({
  name: nameSchema,
  type: z.literal("postgres"),
  postgresConnectionUrl: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .or(z.literal("")),
  clearStoredPostgresConnection: z.boolean().optional(),
  schemaVersion: schemaOptional,
  schemaDoc: docOptional,
});

export type DataSourceCreateSchema = z.infer<typeof dataSourceCreateSchema>;
export type DataSourceUpdateSchema = z.infer<typeof dataSourceUpdateSchema>;
