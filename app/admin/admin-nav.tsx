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
    <nav className="flex flex-wrap items-center gap-1" aria-label="Admin">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;

        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] px-3 text-sm font-semibold transition",
              active
                ? "bg-[var(--hd-orange-soft)] text-[var(--hd-orange-ink)]"
                : "text-[var(--hd-ink-muted)] hover:bg-[var(--hd-surface-muted)] hover:text-[var(--hd-ink)]",
            )}
            href={item.href}
            key={item.href}
          >
            <Icon aria-hidden className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
