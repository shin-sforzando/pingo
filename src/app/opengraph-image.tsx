import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Pingo - Photo bingo judged by AI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Text stays Latin-only: ImageResponse ships a Latin font only, and loading a
// Japanese web font at build time would add a network fetch to every build
export default async function OpengraphImage() {
  const logo = await readFile(
    join(process.cwd(), "public/images/pingo_512x512.png"),
  );
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 64,
        background: "#262a33",
        color: "#ffffff",
      }}
    >
      {/* biome-ignore lint/performance/noImgElement: ImageResponse renders plain HTML; next/image is unavailable here */}
      <img src={logoSrc} width={320} height={320} alt="" />
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 144, color: "#ff2b6b" }}>Pingo</div>
        <div style={{ fontSize: 48, color: "#0fd8d8" }}>
          Photo bingo judged by AI
        </div>
      </div>
    </div>,
    size,
  );
}
