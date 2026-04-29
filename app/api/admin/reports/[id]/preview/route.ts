import { requireAdminSession } from "@/features/auth/server/authorization";
import { executeReportById } from "@/features/report-runner/server/execute-report";
import { jsonError, jsonOk } from "@/features/shared/server/json-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const adminSession = await requireAdminSession();
    const { id } = await params;
    const body = (await request.json()) as {
      parameters?: Record<string, unknown>;
      page?: number;
      pageSize?: number;
    };

    return jsonOk(
      await executeReportById({
        reportId: id,
        parameters: body.parameters ?? {},
        page: body.page ?? 1,
        pageSize: body.pageSize ?? 50,
        userId: adminSession.user.id,
      }),
    );
  } catch (error) {
    return jsonError(error);
  }
}
