import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const bar = (height: number, opacity: number) => (
  <div
    style={{
      width: 30,
      height,
      borderRadius: 8,
      background: `rgba(255,255,255,${opacity})`,
    }}
  />
);

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        gap: 16,
        paddingBottom: 48,
        background: "#0f766e",
      }}
    >
      {bar(44, 0.55)}
      {bar(72, 0.8)}
      {bar(100, 1)}
    </div>,
    size,
  );
}
