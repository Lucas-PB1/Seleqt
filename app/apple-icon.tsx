import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f37720",
        color: "white",
        fontSize: 110,
        fontWeight: 800,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 13,
          width: 105,
        }}
      >
        <div style={{ height: 22, borderRadius: 3, background: "white" }} />
        <div
          style={{
            height: 13,
            width: "70%",
            borderRadius: 3,
            background: "rgba(255,255,255,0.7)",
          }}
        />
        <div
          style={{
            height: 13,
            width: "90%",
            borderRadius: 3,
            background: "white",
          }}
        />
      </div>
    </div>,
    size,
  );
}
