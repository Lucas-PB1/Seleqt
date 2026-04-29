import { z } from "zod";

export const connectionRefSchema = z
  .string()
  .trim()
  .min(2, "Informe um connectionRef.")
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "Use apenas letras, numeros, hifen e underline.");

export const dataSourceInputSchema = z.object({
  name: z.string().trim().min(2, "Informe um nome.").max(120),
  type: z.literal("postgres"),
  connectionRef: connectionRefSchema,
  schemaVersion: z.string().trim().max(80).optional().or(z.literal("")),
  schemaDoc: z.string().trim().max(80_000).optional().or(z.literal("")),
});

export type DataSourceInputSchema = z.infer<typeof dataSourceInputSchema>;
