import { ImageResponse } from "next/og";
import { site } from "@/config/site";
import { accentTheme } from "@/lib/color";
import { getPublicMenu } from "@/server/services/public-menu";

export const alt = "Menu";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

/** WhatsApp / social preview: restaurant name, tagline and a few dishes on the brand colour. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const menu = await getPublicMenu(slug);
  const theme = accentTheme(menu?.restaurant.accent_color);
  const dishes = menu?.categories.flatMap((c) => c.dishes).slice(0, 4).map((d) => d.name_fr) ?? [];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: theme.accent, color: theme.onAccent }}>
        <div style={{ display: "flex", fontSize: 30, fontWeight: 700, opacity: 0.85 }}>MENU</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1.05 }}>{menu?.restaurant.name ?? site.name}</div>
          {menu?.restaurant.tagline_fr && <div style={{ fontSize: 38, opacity: 0.9 }}>{menu.restaurant.tagline_fr}</div>}
          {dishes.length > 0 && <div style={{ fontSize: 30, opacity: 0.8 }}>{dishes.join(" · ")}</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, opacity: 0.85 }}>
          <span>Scannez · Consultez · Commandez</span>
          <span>{site.domain}/{slug}</span>
        </div>
      </div>
    ),
    size,
  );
}
