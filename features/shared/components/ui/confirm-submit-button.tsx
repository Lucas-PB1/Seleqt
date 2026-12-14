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
        "inline-flex h-9 items-center justify-center gap-2 rounded-[var(--radius-control)] px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rs-focus)] focus-visible:ring-offset-2",
        variant === "primary" &&
          "bg-[var(--rs-primary)] text-white shadow-sm hover:bg-[var(--rs-primary-strong)]",
        variant === "secondary" &&
          "border border-[var(--rs-border)] bg-white text-[var(--rs-ink)] hover:bg-[var(--rs-surface-muted)]",
        variant === "ghost" &&
          "text-[var(--rs-ink-muted)] hover:bg-[var(--rs-surface-muted)] hover:text-[var(--rs-ink)]",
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
