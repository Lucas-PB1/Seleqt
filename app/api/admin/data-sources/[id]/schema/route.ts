import { requireAdminSession } from "@/features/auth/server/authorization";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import { buildPostgresSchemaMarkdown } from "@/features/report-runner/lib/schema-markdown";
import { introspectPostgresSchema } from "@/features/report-runner/server/postgres";
import { notFound } from "@/features/shared/lib/app-error";
import { jsonError } from "@/features/shared/server/json-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdminSession();
    const { id } = await params;
    const dataSource = await getDataSourceRepository().get(id);

    if (!dataSource) {
      throw notFound("Fonte de dados nao encontrada.");
    }

    const schema = await introspectPostgresSchema(dataSource);
    const markdown = buildPostgresSchemaMarkdown({
      schemaVersion: dataSource.schemaVersion ?? "v1",
      defaultSchema: "public",
      ...schema,
    });

    return new Response(markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
