import { z } from "zod";

export const parameterTypeSchema = z.enum([
  "text",
  "number",
  "date",
  "boolean",
]);

export const parameterDefinitionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(48)
    .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
  type: parameterTypeSchema,
  label: z.string().trim().max(80).optional(),
  required: z.boolean(),
  defaultValue: z.string().trim().max(200).optional(),
});

export const columnPresentationSchema = z.object({
  semantic: z
    .enum([
      "text",
      "integer",
      "decimal",
      "date",
      "datetime",
      "boolean",
      "json",
      "id",
    ])
    .optional(),
  headerLabel: z.string().trim().max(120).optional(),
  format: z.string().trim().max(80).optional(),
});

export const reportInputSchema = z.object({
  name: z.string().trim().min(2, "Informe um nome.").max(160),
  description: z.string().trim().max(800).optional(),
  dataSourceId: z.string().trim().min(1, "Selecione uma fonte."),
  sql: z.string().trim().min(8, "Informe a SQL."),
  parameterDefinitions: z.array(parameterDefinitionSchema),
  status: z.enum(["draft", "published"]),
  publicEnabled: z.boolean(),
  publicSlug: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-z0-9-]+$/)
    .optional()
    .or(z.literal("")),
  publicAccess: z.enum(["open", "token"]),
  publicTokenHash: z.string().optional(),
  defaultTimezone: z
    .union([z.literal(""), z.string().trim().min(1).max(80)])
    .optional(),
  columnPresentation: z.record(z.string(), columnPresentationSchema).optional(),
});

export type ReportInputSchema = z.infer<typeof reportInputSchema>;

export function parseParameterDefinitions(value: string) {
  if (!value.trim()) {
    return [];
  }

  const parsed = JSON.parse(value) as unknown;
  return z.array(parameterDefinitionSchema).parse(parsed);
}

export function parseColumnPresentation(value: string) {
  if (!value.trim()) {
    return undefined;
  }

  const parsed = JSON.parse(value) as unknown;
  return z.record(z.string(), columnPresentationSchema).parse(parsed);
}
