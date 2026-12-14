import { cn } from "@/features/shared/lib/class-names";

type LogoMarkProps = {
  className?: string;
  title?: string;
};

/** Marca: uma tabela de resultados com a barra de destaque (a linha publicada). */
export function LogoMark({ className, title }: LogoMarkProps) {
  return (
    <svg
      aria-hidden={title ? undefined : true}
      className={cn("h-9 w-9 shrink-0", className)}
      fill="none"
      role={title ? "img" : undefined}
      viewBox="0 0 40 40"
      xmlns="http://www.w3.org/2000/svg"
    >
      {title ? <title>{title}</title> : null}
      <rect fill="#f37720" height="40" rx="10" width="40" />
      <rect
        fill="#fff"
        fillOpacity="0.18"
        height="22"
        rx="3"
        width="24"
        x="8"
        y="9"
      />
      <rect fill="#fff" height="5" rx="1.5" width="24" x="8" y="9" />
      <rect
        fill="#fff"
        fillOpacity="0.7"
        height="2.5"
        rx="1.25"
        width="9"
        x="11"
        y="19"
      />
      <rect
        fill="#fff"
        fillOpacity="0.7"
        height="2.5"
        rx="1.25"
        width="7"
        x="22"
        y="19"
      />
      <rect fill="#fff" height="2.5" rx="1.25" width="9" x="11" y="25" />
      <rect fill="#fff" height="2.5" rx="1.25" width="7" x="22" y="25" />
      <path
        d="M30 28.5l3.5 3.5L38 26"
        stroke="#1b2528"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.6"
        transform="translate(-2 1)"
      />
    </svg>
  );
}

type LogoProps = {
  className?: string;
  /** `dark` = texto claro, para fundos escuros. */
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
};

export function Logo({ className, tone = "light", size = "md" }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 font-bold tracking-tight",
        size === "sm" && "text-base",
        size === "md" && "text-xl",
        size === "lg" && "text-2xl",
        tone === "dark" ? "text-white" : "text-[var(--hd-ink)]",
        className,
      )}
    >
      <LogoMark
        className={cn(
          size === "sm" && "h-7 w-7",
          size === "md" && "h-9 w-9",
          size === "lg" && "h-11 w-11",
        )}
      />
      <span>
        Relatórios<span className="text-[var(--hd-orange)]"> SQL</span>
      </span>
    </span>
  );
}
