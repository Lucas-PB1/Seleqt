import type { Metadata, Viewport } from "next";

import { brand } from "@/lib/brand";

const description =
  "Transforme consultas SQL em relatórios públicos com filtros, gráficos e exportação CSV. PostgreSQL, MySQL e SQL Server.";

export const siteMetadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000"),
  ),
  title: {
    default: brand.name,
    template: `%s · ${brand.name}`,
  },
  description,
  applicationName: brand.name,
  openGraph: {
    title: brand.name,
    description,
    siteName: brand.name,
    locale: "pt_BR",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const siteViewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
};
