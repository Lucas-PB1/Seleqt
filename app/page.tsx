import Link from "next/link";

import {
  ArrowRight,
  BarChart3,
  Database,
  FileCheck2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Logo } from "@/features/shared/components/logo";
import {
  MotionFloat,
  MotionItem,
  MotionReveal,
  MotionStagger,
} from "@/features/shared/components/motion";

export default function Home() {
  const features = [
    {
      icon: Database,
      label: "Fontes SQL",
      value: "Conexões server-only",
    },
    {
      icon: BarChart3,
      label: "Relatórios públicos",
      value: "Scroll infinito e filtros",
    },
    {
      icon: ShieldCheck,
      label: "Operação segura",
      value: "NextAuth + BFF",
    },
  ];

  return (
    <main className="hd-shell relative min-h-screen overflow-hidden text-[var(--hd-ink)]">
      <div className="hd-hero-grid pointer-events-none absolute inset-x-0 top-0 h-[34rem]" />
      <section className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[1.02fr_0.98fr]">
        <div>
          <MotionReveal>
            <Logo />
          </MotionReveal>

          <MotionReveal delay={0.08}>
            <p className="mt-10 inline-flex items-center gap-2 rounded-full border border-[var(--hd-border)] bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--hd-orange)] shadow-sm">
              <Sparkles aria-hidden className="h-3.5 w-3.5" />
              Do SQL à página pública
            </p>
          </MotionReveal>

          <MotionReveal delay={0.14}>
            <h1 className="mt-5 max-w-4xl text-5xl font-semibold leading-[1.04] tracking-tight text-[var(--hd-ink)] sm:text-6xl">
              Transforme consultas SQL em relatórios que qualquer pessoa
              consegue abrir.
            </h1>
          </MotionReveal>

          <MotionReveal delay={0.2}>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--hd-ink-muted)]">
              Conecte fontes PostgreSQL, MySQL e SQL Server (somente leitura),
              valide a consulta, publique uma página com filtros e exporte para
              CSV — com o acesso protegido por token quando precisar.
            </p>
          </MotionReveal>

          <MotionReveal delay={0.26}>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--hd-orange)] px-5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[var(--hd-orange-strong)]"
                href="/admin"
              >
                Abrir admin
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
              <Link
                className="inline-flex h-11 items-center rounded-[var(--radius-control)] border border-[var(--hd-border-strong)] bg-white px-5 text-sm font-semibold text-[var(--hd-ink)] transition hover:-translate-y-0.5 hover:bg-[var(--hd-surface-muted)]"
                href="/login"
              >
                Entrar
              </Link>
            </div>
          </MotionReveal>

          <MotionStagger className="mt-12 grid gap-3 md:grid-cols-3">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <MotionItem key={item.label}>
                  <div className="hd-card h-full p-4 transition hover:-translate-y-1 hover:border-[var(--hd-orange)] hover:shadow-lg">
                    <Icon
                      aria-hidden
                      className="h-5 w-5 text-[var(--hd-orange)]"
                    />
                    <p className="mt-3 text-sm font-semibold text-[var(--hd-ink)]">
                      {item.label}
                    </p>
                    <p className="mt-1 text-sm text-[var(--hd-ink-muted)]">
                      {item.value}
                    </p>
                  </div>
                </MotionItem>
              );
            })}
          </MotionStagger>
        </div>

        <MotionFloat className="hidden lg:block">
          <div className="hd-glass rounded-[var(--radius-surface)] p-5">
            <div className="rounded-[var(--radius-surface)] bg-[var(--hd-ink)] p-5 text-white">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/55">
                    Como funciona
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    Do banco à página
                  </h2>
                </div>
                <span className="rounded-full bg-[var(--hd-orange)] px-3 py-1 text-xs font-semibold">
                  3 passos
                </span>
              </div>

              <div className="mt-8 grid gap-3">
                {[
                  {
                    icon: FileCheck2,
                    label: "SQL revisado",
                    value: "Somente SELECT",
                  },
                  {
                    icon: LockKeyhole,
                    label: "Segredos protegidos",
                    value: "Backend Next.js",
                  },
                  {
                    icon: BarChart3,
                    label: "Entrega pública",
                    value: "Filtros, busca e CSV",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      className="rounded-[var(--radius-surface)] border border-white/10 bg-white/7 p-4"
                      key={item.label}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] bg-white/10 text-[var(--hd-orange)]">
                          <Icon aria-hidden className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{item.label}</p>
                          <p className="text-xs text-white/55">{item.value}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <pre className="mt-8 overflow-x-auto rounded-[var(--radius-surface)] bg-black/30 p-4 text-xs leading-6 text-white/80">
                <code>
                  <span className="text-[var(--hd-orange)]">select</span>{" "}
                  cliente, sum(valor){"\n"}
                  <span className="text-[var(--hd-orange)]">from</span> vendas
                  {"\n"}
                  <span className="text-[var(--hd-orange)]">where</span> data
                  &gt;= :inicio{"\n"}
                  <span className="text-[var(--hd-orange)]">group by</span> 1
                </code>
              </pre>
            </div>
          </div>
        </MotionFloat>
      </section>
    </main>
  );
}
