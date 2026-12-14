import { cn } from "@/features/shared/lib/class-names";
import { brand } from "@/lib/brand";

type LogoMarkProps = {
  className?: string;
  title?: string;
};

/** Marca: tres barras crescentes — o resultado de uma consulta virando relatorio. */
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
      <rect fill="#0f766e" height="40" rx="10" width="40" />
      <rect
        fill="#fff"
        fillOpacity="0.55"
        height="9"
        rx="2"
        width="6.5"
        x="9"
        y="22"
      />
      <rect
        fill="#fff"
        fillOpacity="0.8"
        height="15"
        rx="2"
        width="6.5"
        x="17.5"
        y="16"
      />
      <rect fill="#fff" height="21" rx="2" width="6.5" x="26" y="10" />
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
        tone === "dark" ? "text-white" : "text-[var(--rs-ink)]",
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
      <span>{brand.name}</span>
    </span>
  );
}
