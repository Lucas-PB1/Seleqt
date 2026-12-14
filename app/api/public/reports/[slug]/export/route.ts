import { exportPublishedReportBySlug } from "@/features/public-reports/server/public-report-service";
import { toCsv } from "@/features/report-runner/lib/csv";
import { jsonError } from "@/features/shared/server/json-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RESERVED = new Set(["t", "page", "pageSize"]);

function safeFileName(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

  return `${base || "relatorio"}.csv`;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const url = new URL(request.url);
    const parameters: Record<string, unknown> = {};

    for (const [key, value] of url.searchParams.entries()) {
      if (!RESERVED.has(key)) {
        parameters[key] = value;
      }
    }

    const { name, columns, rows } = await exportPublishedReportBySlug({
      slug,
      token: url.searchParams.get("t") ?? undefined,
      parameters,
    });

    return new Response(toCsv(columns, rows), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="${safeFileName(name)}"`,
        "Content-Type": "text/csv; charset=utf-8",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
