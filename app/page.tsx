import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-16">
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-300">
          BFF seguro para dados SQL
        </p>
        <h1 className="mt-4 max-w-3xl text-5xl font-semibold leading-tight">
          Relatorios publicados a partir de SQL revisado.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-300">
          Admin autenticado, fontes Postgres server-only, landing publica e
          sugestao de SQL com revisao humana antes de qualquer execucao.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            className="rounded-md bg-emerald-400 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
            href="/admin"
          >
            Abrir admin
          </Link>
          <Link
            className="rounded-md border border-white/20 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            href="/login"
          >
            Entrar
          </Link>
        </div>
      </div>
    </main>
  );
}
