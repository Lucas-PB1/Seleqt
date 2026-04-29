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
    };

    return jsonOk(
      await suggestSqlForDataSource({
        userId: adminSession.user.id,
        dataSourceId: body.dataSourceId ?? "",
        prompt: body.prompt ?? "",
      }),
    );
  } catch (error) {
    return jsonError(error);
  }
}
