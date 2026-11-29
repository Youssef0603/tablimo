import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export function generateStaticParams() { return [{ size: "192" }, { size: "512" }]; }

/** App icon generated at build time: white "T" on the brand colour (maskable-safe). */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const s = (await params).size === "512" ? 512 : 192;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#c24a27", color: "#fff", fontSize: s * 0.56, fontWeight: 800 }}>
        T
      </div>
    ),
    { width: s, height: s },
  );
}
