import type { ComponentType, ReactNode, SVGProps } from "react";

import { LoaderCircle, Search } from "lucide-react";

import { cn } from "@/features/shared/lib/class-names";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rs-focus)] focus-visible:ring-offset-2";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  icon?: Icon;
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  icon: IconComponent,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold transition disabled:cursor-not-allowed disabled:opacity-45",
        focusRing,
        size === "sm" ? "h-9 px-3 text-sm" : "h-10 px-4 text-sm",
        variant === "primary" &&
          "bg-[var(--rs-primary)] text-white shadow-sm hover:bg-[var(--rs-primary-strong)]",
        variant === "secondary" &&
          "border border-[var(--rs-border)] bg-white text-[var(--rs-ink)] hover:bg-[var(--rs-surface-muted)]",
        variant === "ghost" &&
          "text-[var(--rs-ink-muted)] hover:bg-[var(--rs-surface-muted)] hover:text-[var(--rs-ink)]",
        variant === "danger" &&
          "border border-red-200 bg-white text-red-700 hover:bg-red-50",
        className,
      )}
      {...props}
    >
      {IconComponent ? <IconComponent aria-hidden className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

type LinkButtonProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  icon?: Icon;
};

export function LinkButton({
  className,
  variant = "primary",
  size = "md",
  icon: IconComponent,
  children,
  ...props
}: LinkButtonProps) {
  return (
    <a
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold transition",
        focusRing,
        size === "sm" ? "h-9 px-3 text-sm" : "h-10 px-4 text-sm",
        variant === "primary" &&
          "bg-[var(--rs-primary)] text-white shadow-sm hover:bg-[var(--rs-primary-strong)]",
        variant === "secondary" &&
          "border border-[var(--rs-border)] bg-white text-[var(--rs-ink)] hover:bg-[var(--rs-surface-muted)]",
        variant === "ghost" &&
          "text-[var(--rs-ink-muted)] hover:bg-[var(--rs-surface-muted)] hover:text-[var(--rs-ink)]",
        variant === "danger" &&
          "border border-red-200 bg-white text-red-700 hover:bg-red-50",
        className,
      )}
      {...props}
    >
      {IconComponent ? <IconComponent aria-hidden className="h-4 w-4" /> : null}
      {children}
    </a>
  );
}

type FieldProps = {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <label
        className="block text-sm font-semibold text-[var(--rs-ink)]"
        htmlFor={htmlFor}
      >
        {label}
        {required ? <span className="text-[var(--rs-primary)]"> *</span> : null}
      </label>
      {children}
      {hint ? (
        <p className="text-xs leading-relaxed text-[var(--rs-ink-muted)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const inputClassName = cn(
  "h-10 w-full rounded-[var(--radius-control)] border border-[var(--rs-border-strong)] bg-white px-3 text-sm text-[var(--rs-ink)] transition placeholder:text-[var(--rs-ink-subtle)]",
  "focus:border-[var(--rs-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--rs-primary-soft)]",
);

export const textAreaClassName = cn(
  "w-full rounded-[var(--radius-control)] border border-[var(--rs-border-strong)] bg-white px-3 py-2 text-sm text-[var(--rs-ink)] transition placeholder:text-[var(--rs-ink-subtle)]",
  "focus:border-[var(--rs-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--rs-primary-soft)]",
);

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputClassName, props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputClassName, props.className)} />;
}

export function Textarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  return (
    <textarea {...props} className={cn(textAreaClassName, props.className)} />
  );
}

type BadgeProps = {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "brand";
  className?: string;
};

export function Badge({ children, tone = "neutral", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full px-2.5 text-xs font-semibold",
        tone === "neutral" &&
          "bg-[var(--rs-surface-muted)] text-[var(--rs-ink-muted)]",
        tone === "success" && "bg-emerald-50 text-emerald-800",
        tone === "warning" && "bg-amber-50 text-amber-800",
        tone === "danger" && "bg-red-50 text-red-700",
        tone === "brand" &&
          "bg-[var(--rs-primary-soft)] text-[var(--rs-primary-ink)]",
        className,
      )}
    >
      {children}
    </span>
  );
}

type AlertProps = {
  title?: ReactNode;
  children: ReactNode;
  tone?: "info" | "success" | "warning" | "danger";
  className?: string;
};

export function Alert({
  title,
  children,
  tone = "info",
  className,
}: AlertProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-surface)] border px-4 py-3 text-sm",
        tone === "info" && "border-sky-200 bg-sky-50 text-sky-950",
        tone === "success" &&
          "border-emerald-200 bg-emerald-50 text-emerald-950",
        tone === "warning" && "border-amber-200 bg-amber-50 text-amber-950",
        tone === "danger" && "border-red-200 bg-red-50 text-red-900",
        className,
      )}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={cn(title ? "mt-1" : "", "leading-relaxed")}>
        {children}
      </div>
    </div>
  );
}

type EmptyStateProps = {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: Icon;
};

export function EmptyState({
  title,
  description,
  action,
  icon: IconComponent,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-[var(--radius-surface)] border border-dashed border-[var(--rs-border)] bg-white px-6 py-10 text-center">
      {IconComponent ? (
        <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rs-primary-soft)] text-[var(--rs-primary)]">
          <IconComponent aria-hidden className="h-5 w-5" />
        </span>
      ) : null}
      <p className="text-base font-semibold text-[var(--rs-ink)]">{title}</p>
      {description ? (
        <p className="mt-1 max-w-md text-sm leading-6 text-[var(--rs-ink-muted)]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

type PageHeaderProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
};

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rs-primary)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--rs-ink)]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--rs-ink-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

export function CommandBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-white p-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function DataToolbar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-5",
        className,
      )}
    >
      {children}
    </div>
  );
}

type DataTableColumn<T> = {
  key: string;
  header: ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  render: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  empty?: ReactNode;
  className?: string;
};

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  empty,
  className,
}: DataTableProps<T>) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-white",
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-[var(--rs-surface-muted)] text-xs uppercase tracking-[0.08em] text-[var(--rs-ink-muted)]">
            <tr>
              {columns.map((column) => (
                <th
                  className={cn(
                    "whitespace-nowrap px-4 py-3 font-semibold",
                    column.align === "right" && "text-right",
                    column.align === "center" && "text-center",
                    column.className,
                  )}
                  key={column.key}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rs-border)]">
            {rows.length === 0 ? (
              <tr>
                <td
                  className="px-4 py-8 text-center text-[var(--rs-ink-muted)]"
                  colSpan={columns.length}
                >
                  {empty ?? "Nenhum registro encontrado."}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  className="hover:bg-[var(--rs-surface-muted)]"
                  key={getRowKey(row)}
                >
                  {columns.map((column) => (
                    <td
                      className={cn(
                        "px-4 py-3 align-middle text-[var(--rs-ink)]",
                        column.align === "right" && "text-right",
                        column.align === "center" && "text-center",
                        column.className,
                      )}
                      key={column.key}
                    >
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function LoadingState({ label = "Carregando" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-[var(--rs-ink-muted)]">
      <LoaderCircle aria-hidden className="h-4 w-4 animate-spin" />
      {label}
    </span>
  );
}

export function SearchInput(
  props: React.InputHTMLAttributes<HTMLInputElement>,
) {
  return (
    <div className="relative">
      <Search
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--rs-ink-subtle)]"
      />
      <input
        {...props}
        className={cn(inputClassName, "pl-9", props.className)}
        type={props.type ?? "search"}
      />
    </div>
  );
}
