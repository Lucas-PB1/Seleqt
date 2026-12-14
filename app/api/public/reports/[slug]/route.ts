import { parsePaginationParams } from "@/features/public-reports/lib/pagination";
import { executePublishedReportBySlug } from "@/features/public-reports/server/public-report-service";
import { jsonError, jsonOk } from "@/features/shared/server/json-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parametersFromUrl(url: URL) {
  const parameters: Record<string, unknown> = {};

  for (const [key, value] of url.searchParams.entries()) {
    if (!["t", "page", "pageSize"].includes(key)) {
      parameters[key] = value;
    }
  }

  return parameters;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const url = new URL(request.url);
    const pagination = parsePaginationParams({
      page: url.searchParams.get("page"),
      pageSize: url.searchParams.get("pageSize"),
    });

    return jsonOk(
      await executePublishedReportBySlug({
        slug,
        token: url.searchParams.get("t") ?? undefined,
        parameters: parametersFromUrl(url),
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    );
  } catch (error) {
    return jsonError(error);
  }
}
