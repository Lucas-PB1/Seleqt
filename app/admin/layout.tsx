import Link from "next/link";

import { SignOutButton, requireAdminPage } from "@/features/auth";
import { Logo } from "@/features/shared/components/logo";

import { AdminNav } from "./admin-nav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireAdminPage();

  return (
    <div className="rs-shell min-h-screen pb-24 text-[var(--rs-ink)] lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-[var(--rs-border)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:py-3">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              className="inline-flex shrink-0 items-center rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rs-focus)] focus-visible:ring-offset-2"
              href="/admin"
            >
              <Logo size="sm" />
            </Link>
            <p className="hidden min-w-0 truncate border-l border-[var(--rs-border)] pl-4 text-xs text-[var(--rs-ink-muted)] md:block">
              {user.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AdminNav />
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
