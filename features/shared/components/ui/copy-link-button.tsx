"use client";

import { useState } from "react";

import { Check, Link2 } from "lucide-react";

import { Button } from "@/features/shared/components/ui";

/** Copia `href` (relativo é resolvido contra a origem atual) para a área de transferência. */
export function CopyLinkButton({
  href,
  label = "Copiar link",
  size = "sm",
}: {
  href?: string;
  label?: string;
  size?: "sm" | "md";
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = new URL(href ?? window.location.href, window.location.origin);

    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copie o link:", url.toString());
    }
  }

  return (
    <Button
      icon={copied ? Check : Link2}
      onClick={() => void copy()}
      size={size}
      type="button"
      variant="secondary"
    >
      {copied ? "Copiado!" : label}
    </Button>
  );
}
