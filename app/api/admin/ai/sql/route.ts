import { suggestSqlForDataSource } from "@/features/ai-sql/server/suggest-sql";
import { requireAdminSession } from "@/features/auth/server/authorization";
import { jsonError, jsonOk } from "@/features/shared/server/json-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const adminSession = await requireAdminSession();
    const body = (await request.json()) as {
      dataSourceId?: string;
      prompt?: string;
      mode?: "full" | "wire_filters" | "fix";
      errorMessage?: string;
      currentSql?: string;
      filterColumns?: Array<{
        tableSchema: string;
        tableName: string;
        columnName: string;
        dataType: string;
      }>;
    };

    return jsonOk(
      await suggestSqlForDataSource({
        userId: adminSession.user.id,
        dataSourceId: body.dataSourceId ?? "",
        prompt: body.prompt ?? "",
        mode: body.mode,
        currentSql: body.currentSql,
        errorMessage: body.errorMessage,
        filterColumns: body.filterColumns,
      }),
    );
  } catch (error) {
    return jsonError(error);
  }
}
