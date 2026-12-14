import { notFound, unauthorized } from "next/navigation";

import { PublicReportInfinite } from "@/features/public-reports";
import {
  getOneQueryValue,
  parsePaginationParams,
} from "@/features/public-reports/lib/pagination";
import { executePublishedReportBySlug } from "@/features/public-reports/server/public-report-service";
import { getReportRepository } from "@/features/reports/server/report-repository";
import { Alert } from "@/features/shared/components/ui";
import { pickAppErrorPayload } from "@/features/shared/lib/app-error";

async function getPublicReportResult(input: {
  slug: string;
  token?: string;
  parameters: Record<string, string | undefined>;
  page: number;
  pageSize: number;
}) {
  try {
    return await executePublishedReportBySlug(input);
  } catch (error) {
    const payload = pickAppErrorPayload(error);
    if (payload?.code === "NOT_FOUND") {
      notFound();
    }
    if (payload?.code === "UNAUTHORIZED") {
      unauthorized();
    }
    if (payload?.code === "FORBIDDEN") {
      unauthorized();
    }
    if (payload?.code === "BAD_REQUEST") {
      return { errorMessage: payload.message };
    }
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getReportRepository()
    .getBySlug(slug)
    .catch(() => null);
  const isPublic =
    report?.status === "published" && report.publicEnabled === true;

  return {
    title: isPublic ? report.name : "Relatório",
    description: isPublic ? report.description : undefined,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function PublicReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const token = getOneQueryValue(query.t);
  const { pageSize } = parsePaginationParams({
    pageSize: query.pageSize,
  });
  const parameters = Object.fromEntries(
    Object.entries(query)
      .filter(([key]) => !["t", "page", "pageSize"].includes(key))
      .map(([key, value]) => [key, getOneQueryValue(value)]),
  ) as Record<string, string | undefined>;

  const reportResult = await getPublicReportResult({
    slug,
    token,
    parameters,
    page: 1,
    pageSize,
  });

  if ("errorMessage" in reportResult) {
    return (
      <main className="hd-shell min-h-screen px-4 py-8">
        <div className="mx-auto max-w-3xl">
          <Alert title="Não foi possível carregar o relatório" tone="warning">
            {reportResult.errorMessage}
          </Alert>
        </div>
      </main>
    );
  }

  const { report, result } = reportResult;

  return (
    <main className="hd-shell min-h-screen px-4 py-8">
      <div className="mx-auto max-w-7xl">
        <PublicReportInfinite
          description={report.description}
          initialResult={result}
          key={`${slug}:${token ?? ""}:${pageSize}:${JSON.stringify(parameters)}`}
          parameterDefinitions={report.parameterDefinitions}
          parameterQuery={parameters}
          slug={slug}
          title={report.name}
          token={token}
        />
      </div>
    </main>
  );
}
