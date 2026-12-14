import type { Metadata, Viewport } from "next";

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
    default: "Relatórios SQL",
    template: "%s · Relatórios SQL",
  },
  description,
  applicationName: "Relatórios SQL",
  openGraph: {
    title: "Relatórios SQL",
    description,
    siteName: "Relatórios SQL",
    locale: "pt_BR",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const siteViewport: Viewport = {
  themeColor: "#f37720",
  width: "device-width",
  initialScale: 1,
};
