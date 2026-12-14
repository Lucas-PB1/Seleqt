import { requireAdminSession } from "@/features/auth/server/authorization";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import { introspectDataSourceSchema } from "@/features/report-runner/server/sql-engines";
import { notFound } from "@/features/shared/lib/app-error";
import { jsonError, jsonOk } from "@/features/shared/server/json-response";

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

    const schema = await introspectDataSourceSchema(dataSource);

    const columns = schema.columns.map((row) => ({
      tableSchema: row.table_schema,
      tableName: row.table_name,
      columnName: row.column_name,
      dataType: row.data_type,
    }));

    return jsonOk({ columns });
  } catch (error) {
    return jsonError(error);
  }
}
