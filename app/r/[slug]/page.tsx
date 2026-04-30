import { notFound, unauthorized } from "next/navigation";

import { PublicReportInfinite } from "@/features/public-reports";
import { executePublishedReportBySlug } from "@/features/public-reports/server/public-report-service";
import { pickAppErrorPayload } from "@/features/shared/lib/app-error";

function getOne(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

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

  return {
    title: `Relatorio ${slug}`,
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
  const token = getOne(query.t);
  const rawPageSize = Number(getOne(query.pageSize) ?? 150);
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize > 0
      ? Math.min(Math.max(Math.floor(rawPageSize), 1), 200)
      : 150;
  const parameters = Object.fromEntries(
    Object.entries(query)
      .filter(([key]) => !["t", "page", "pageSize"].includes(key))
      .map(([key, value]) => [key, getOne(value)]),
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
      <main className="min-h-screen bg-zinc-100 px-4 py-8">
        <div className="mx-auto max-w-3xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-6 text-zinc-900 shadow-sm">
          <h1 className="text-lg font-semibold text-zinc-800">
            Nao foi possivel carregar o relatorio
          </h1>
          <p className="mt-2 text-sm text-zinc-700">{reportResult.errorMessage}</p>
          <p className="mt-4 text-xs text-zinc-500">
            Corrija os parametros na URL ou no admin (SQL e definicoes de parametros devem usar os
            mesmos nomes, por exemplo <code className="rounded bg-zinc-200 px-1">:nome_cliente</code>
            ).
          </p>
        </div>
      </main>
    );
  }

  const { report, result } = reportResult;

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-8">
      <div className="mx-auto max-w-7xl">
        <PublicReportInfinite
          description={report.description}
          initialResult={result}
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
