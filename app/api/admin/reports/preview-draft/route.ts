import { z } from "zod";

import { requireAdminSession } from "@/features/auth/server/authorization";
import { executeReportPreviewDraft } from "@/features/report-runner/server/execute-report";
import { badRequest } from "@/features/shared/lib/app-error";
import { jsonError, jsonOk } from "@/features/shared/server/json-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  dataSourceId: z.string().trim().min(1, "Selecione uma fonte."),
  sql: z.string().trim().min(8, "SQL muito curta."),
  parameterDefinitions: z.string().optional().default("[]"),
  parameters: z.record(z.string(), z.unknown()).optional().default({}),
  page: z.number().int().min(1).max(10_000).optional().default(1),
  pageSize: z.number().int().min(1).max(200).optional().default(50),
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

    return jsonOk(
      await executeReportPreviewDraft({
        dataSourceId: parsed.data.dataSourceId,
        sql: parsed.data.sql,
        parameterDefinitionsJson: parsed.data.parameterDefinitions,
        parameters: parsed.data.parameters,
        page: parsed.data.page,
        pageSize: parsed.data.pageSize,
      }),
    );
  } catch (error) {
    return jsonError(error);
  }
}
