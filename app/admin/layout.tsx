import Image from "next/image";
import Link from "next/link";

import { SignOutButton, requireAdminPage } from "@/features/auth";

import { AdminNav } from "./admin-nav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireAdminPage();

  return (
    <div className="hd-shell min-h-screen text-[var(--hd-ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--hd-border)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              className="inline-flex shrink-0 items-center rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hd-focus)] focus-visible:ring-offset-2"
              href="/admin"
            >
              <Image
                alt="HostDime"
                className="h-10 w-auto"
                height={80}
                priority
                src="/brand/hostdime-logo.png"
                width={390}
              />
            </Link>
            <div className="min-w-0 border-l border-[var(--hd-border)] pl-4">
              <p className="text-sm font-semibold text-[var(--hd-ink)]">
                Reports
              </p>
              <p className="truncate text-xs text-[var(--hd-ink-muted)]">
                {user.email}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AdminNav />
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
