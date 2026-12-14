import { ImageResponse } from "next/og";

export const alt = "Relatórios SQL — do SQL à página pública";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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
        background: "#1b2528",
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
            background: "#f37720",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 52,
            fontWeight: 800,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              width: 48,
            }}
          >
            <div style={{ height: 10, borderRadius: 3, background: "white" }} />
            <div
              style={{
                height: 6,
                width: "70%",
                borderRadius: 3,
                background: "rgba(255,255,255,0.7)",
              }}
            />
            <div
              style={{
                height: 6,
                width: "90%",
                borderRadius: 3,
                background: "white",
              }}
            />
          </div>
        </div>
        <div style={{ fontSize: 48, fontWeight: 800, display: "flex" }}>
          Relatórios{" "}
          <span style={{ color: "#f37720", marginLeft: 12 }}>SQL</span>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>
          Do SQL à página pública.
        </div>
        <div style={{ fontSize: 32, color: "rgba(255,255,255,0.65)" }}>
          Filtros, gráficos e CSV · PostgreSQL, MySQL e SQL Server
        </div>
      </div>
    </div>,
    size,
  );
}
