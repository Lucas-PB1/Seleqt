import { ImageResponse } from "next/og";

import { brand } from "@/lib/brand";

export const alt = `${brand.name} — ${brand.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const bar = (height: number, opacity: number) => (
  <div
    style={{
      width: 14,
      height,
      borderRadius: 4,
      background: `rgba(255,255,255,${opacity})`,
    }}
  />
);

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#0f1b24",
        color: "white",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <div
          style={{
            width: 88,
            height: 88,
            borderRadius: 22,
            background: "#0f766e",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            gap: 7,
            paddingBottom: 22,
          }}
        >
          {bar(20, 0.55)}
          {bar(34, 0.8)}
          {bar(46, 1)}
        </div>
        <div style={{ fontSize: 52, fontWeight: 800, display: "flex" }}>
          {brand.name}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1.05 }}>
          {brand.tagline}
        </div>
        <div style={{ fontSize: 32, color: "rgba(255,255,255,0.65)" }}>
          Filtros, gráficos e CSV · PostgreSQL, MySQL e SQL Server
        </div>
      </div>
    </div>,
    size,
  );
}
