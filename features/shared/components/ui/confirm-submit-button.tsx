"use client";

import type { ReactNode } from "react";

import { Trash2 } from "lucide-react";

import { cn } from "@/features/shared/lib/class-names";

export function ConfirmSubmitButton({
  children,
  message,
  variant = "danger",
}: {
  children: ReactNode;
  message: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return (
    <button
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-[var(--radius-control)] px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hd-focus)] focus-visible:ring-offset-2",
        variant === "primary" &&
          "bg-[var(--hd-orange)] text-white shadow-sm hover:bg-[var(--hd-orange-strong)]",
        variant === "secondary" &&
          "border border-[var(--hd-border)] bg-white text-[var(--hd-ink)] hover:bg-[var(--hd-surface-muted)]",
        variant === "ghost" &&
          "text-[var(--hd-ink-muted)] hover:bg-[var(--hd-surface-muted)] hover:text-[var(--hd-ink)]",
        variant === "danger" &&
          "border border-red-200 bg-white text-red-700 hover:bg-red-50",
      )}
      onClick={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
      type="submit"
    >
      {variant === "danger" ? <Trash2 aria-hidden className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}
