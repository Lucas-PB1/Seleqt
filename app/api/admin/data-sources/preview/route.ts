import { z } from "zod";

import { requireAdminSession } from "@/features/auth/server/authorization";
import {
  connectionUrlSchema,
  dataSourceTypeSchema,
  validateConnectionUrlForType,
} from "@/features/data-sources/lib/validation";
import {
  buildSchemaMarkdownForType,
  dataSourceTypeLabels,
  introspectSchemaFromConnectionStringForType,
  testConnectionStringForType,
} from "@/features/report-runner/server/sql-engines";
import {
  badRequest,
  integrationError,
  isAppError,
} from "@/features/shared/lib/app-error";
import { jsonError, jsonOk } from "@/features/shared/server/json-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    connectionUrl: connectionUrlSchema,
    type: dataSourceTypeSchema,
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

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const json: unknown = await request.json();
    const parsed = bodySchema.safeParse(json);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Payload invalido.";

      return jsonError(badRequest(message));
    }

    const url = parsed.data.connectionUrl.trim();
    const typeLabel = dataSourceTypeLabels[parsed.data.type];

    let test;

    try {
      test = await testConnectionStringForType(parsed.data.type, url);
    } catch (error) {
      if (isAppError(error)) {
        throw error;
      }

      throw integrationError(
        `Nao foi possivel ligar ao ${typeLabel}. Verifique a URL (host, porta, utilizador e senha).`,
      );
    }

    if (!test.ok) {
      throw integrationError(`Conexao ${typeLabel} recusou (SELECT 1).`);
    }

    let schema;

    try {
      schema = await introspectSchemaFromConnectionStringForType(
        parsed.data.type,
        url,
      );
    } catch (error) {
      if (isAppError(error)) {
        throw error;
      }

      throw integrationError(
        "Ligou ao servidor mas falhou ao ler o schema (information_schema).",
      );
    }

    const schemaVersion = new Date().toISOString().slice(0, 10);
    const schemaMarkdown = buildSchemaMarkdownForType({
      type: parsed.data.type,
      schemaVersion,
      ...schema,
    });

    return jsonOk({
      durationMs: test.durationMs,
      schemaVersion,
      schemaMarkdown,
    });
  } catch (error) {
    return jsonError(error);
  }
}
