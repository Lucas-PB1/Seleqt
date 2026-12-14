import Link from "next/link";
import { notFound, unauthorized } from "next/navigation";

import { PublicReportInfinite } from "@/features/public-reports";
import {
  getOneQueryValue,
  parsePaginationParams,
} from "@/features/public-reports/lib/pagination";
import { executePublishedReportBySlug } from "@/features/public-reports/server/public-report-service";
import { getReportRepository } from "@/features/reports/server/report-repository";
import { Logo } from "@/features/shared/components/logo";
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
      <PublicShell>
        <div className="mx-auto max-w-3xl">
          <Alert title="Não foi possível carregar o relatório" tone="warning">
            {reportResult.errorMessage}
          </Alert>
        </div>
      </PublicShell>
    );
  }

  const { report, result } = reportResult;

  return (
    <PublicShell>
      <PublicReportInfinite
        description={report.description}
        initialResult={result}
        key={`${slug}:${token ?? ""}:${pageSize}:${JSON.stringify(parameters)}`}
        parameterDefinitions={report.parameterDefinitions}
        parameterQuery={parameters}
        slug={slug}
        title={report.name}
        token={token}
        updatedAt={formatUpdatedAt(report.defaultTimezone)}
      />
    </PublicShell>
  );
}

function formatUpdatedAt(timeZone?: string) {
  const options: Intl.DateTimeFormatOptions = {
    dateStyle: "short",
    timeStyle: "short",
  };

  try {
    return new Intl.DateTimeFormat("pt-BR", {
      ...options,
      timeZone: timeZone || "America/Sao_Paulo",
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("pt-BR", options).format(new Date());
  }
}

function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="hd-shell flex min-h-screen flex-col">
      <header className="border-b border-[var(--hd-border)] bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center px-4 py-3 sm:px-6">
          <Link href="/" aria-label="Relatórios SQL — início">
            <Logo size="sm" />
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
      <footer className="border-t border-[var(--hd-border)] py-5 text-center text-xs text-[var(--hd-ink-subtle)]">
        Publicado com Relatórios SQL
      </footer>
    </div>
  );
}
