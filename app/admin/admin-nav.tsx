"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BarChart3, Database, LayoutDashboard } from "lucide-react";

import { cn } from "@/features/shared/lib/class-names";

const items = [
  {
    href: "/admin",
    label: "Painel",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/data-sources",
    label: "Fontes",
    icon: Database,
  },
  {
    href: "/admin/reports",
    label: "Relatórios",
    icon: BarChart3,
  },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-[var(--hd-border)] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:static lg:flex lg:items-center lg:gap-1 lg:border-0 lg:bg-transparent lg:pb-0"
    >
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;

        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition lg:inline-flex lg:h-10 lg:flex-row lg:gap-2 lg:rounded-[var(--radius-control)] lg:px-3 lg:text-sm",
              active
                ? "bg-[var(--hd-orange-soft)] text-[var(--hd-orange-ink)]"
                : "text-[var(--hd-ink-muted)] hover:bg-[var(--hd-surface-muted)] hover:text-[var(--hd-ink)]",
            )}
            href={item.href}
            key={item.href}
          >
            <Icon aria-hidden className="h-5 w-5 lg:h-4 lg:w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
