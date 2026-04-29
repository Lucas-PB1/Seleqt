import { notFound } from "next/navigation";

import { ReportTable } from "@/features/public-reports";
import { executePublishedReportBySlug } from "@/features/public-reports/server/public-report-service";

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
  } catch {
    return null;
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
  const page = Number(getOne(query.page) ?? 1);
  const pageSize = Number(getOne(query.pageSize) ?? 50);
  const parameters = Object.fromEntries(
    Object.entries(query)
      .filter(([key]) => !["t", "page", "pageSize"].includes(key))
      .map(([key, value]) => [key, getOne(value)]),
  );

  const reportResult = await getPublicReportResult({
    slug,
    token,
    parameters,
    page,
    pageSize,
  });

  if (!reportResult) {
    notFound();
  }

  const { report, result } = reportResult;

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
            Relatorio publico
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-zinc-950">
            {report.name}
          </h1>
          {report.description ? (
            <p className="mt-2 max-w-3xl text-zinc-600">{report.description}</p>
          ) : null}
        </div>
        <ReportTable result={result} />
      </div>
    </main>
  );
}
