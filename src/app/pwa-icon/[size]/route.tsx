import { ImageResponse } from "next/og";
import { IconImage } from "@/components/brand/icon-image";

export const dynamic = "force-static";
export function generateStaticParams() { return [{ size: "192" }, { size: "512" }]; }

/** App icon generated at build time: the Tablimo mark (maskable-safe). */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const s = (await params).size === "512" ? 512 : 192;
  return new ImageResponse(
    <IconImage size={s} inset={Math.round(s * 0.12)} />,
    { width: s, height: s },
  );
}
