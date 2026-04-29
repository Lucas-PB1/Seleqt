import { requireAdminSession } from "@/features/auth/server/authorization";
import { postgresUrlSchema } from "@/features/data-sources/lib/validation";
import { buildPostgresSchemaMarkdown } from "@/features/report-runner/lib/schema-markdown";
import {
  introspectPostgresSchemaFromConnectionString,
  testPostgresConnectionString,
} from "@/features/report-runner/server/postgres";
import {
  badRequest,
  integrationError,
  isAppError,
} from "@/features/shared/lib/app-error";
import { jsonError, jsonOk } from "@/features/shared/server/json-response";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  postgresConnectionUrl: postgresUrlSchema,
});

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const json: unknown = await request.json();
    const parsed = bodySchema.safeParse(json);

    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Payload invalido.";

      return jsonError(badRequest(message));
    }

    const url = parsed.data.postgresConnectionUrl.trim();

    let test;

    try {
      test = await testPostgresConnectionString(url);
    } catch (error) {
      if (isAppError(error)) {
        throw error;
      }

      throw integrationError(
        "Nao foi possivel ligar ao Postgres. Verifique a URL (host, porta, utilizador e senha).",
      );
    }

    if (!test.ok) {
      throw integrationError("Conexao Postgres recusou (SELECT 1).");
    }

    let schema;

    try {
      schema = await introspectPostgresSchemaFromConnectionString(url);
    } catch (error) {
      if (isAppError(error)) {
        throw error;
      }

      throw integrationError(
        "Ligou ao servidor mas falhou ao ler o schema (information_schema).",
      );
    }

    const schemaVersion = new Date().toISOString().slice(0, 10);
    const schemaMarkdown = buildPostgresSchemaMarkdown({
      schemaVersion,
      defaultSchema: "public",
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
