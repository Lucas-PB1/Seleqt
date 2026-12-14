import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Relatórios SQL",
    short_name: "Relatórios",
    description: "Do SQL à página pública.",
    start_url: "/admin",
    display: "standalone",
    background_color: "#eef2f3",
    theme_color: "#f37720",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
