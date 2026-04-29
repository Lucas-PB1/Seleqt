import Link from "next/link";

import { SignOutButton, requireAdminPage } from "@/features/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireAdminPage();

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white text-zinc-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <Link className="text-lg font-semibold text-zinc-950" href="/admin">
              Relatorios SQL
            </Link>
            <p className="text-sm text-zinc-500">{user.email}</p>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              className="rounded-md px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
              href="/admin/data-sources"
            >
              Fontes
            </Link>
            <Link
              className="rounded-md px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
              href="/admin/reports"
            >
              Relatorios
            </Link>
            <Link
              className="rounded-md px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
              href="/admin/reports/ver"
            >
              Explorar
            </Link>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
