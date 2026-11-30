/**
 * Tablimo mark: an orange table-shaped "T" (tabletop + leg) inside QR-scan corners, on white.
 * Shared by the React logo, the app icons and the SVG files in /public/brand.
 */
export const BRAND = { color: "#C24A27", ink: "#0E0E10", edge: "#E6E6E9" } as const;
export const MARK_VIEWBOX = "0 0 48 48";
export const MARK = {
  corners: "M10 16v-4a2 2 0 0 1 2-2h4M32 10h4a2 2 0 0 1 2 2v4M38 32v4a2 2 0 0 1-2 2h-4M16 38h-4a2 2 0 0 1-2-2v-4",
  top: { x: 14.5, y: 16.5, width: 19, height: 5, rx: 2.5 },
  leg: { x: 21.5, y: 17, width: 5, height: 15.5, rx: 2.5 },
} as const;

/** The mark as a standalone SVG string (files, emails, printing). */
export function markSvg(size = 48, { edge = true }: { edge?: boolean } = {}): string {
  const r = (o: { x: number; y: number; width: number; height: number; rx: number }) =>
    `<rect x="${o.x}" y="${o.y}" width="${o.width}" height="${o.height}" rx="${o.rx}" fill="${BRAND.color}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${MARK_VIEWBOX}">${edge ? `<rect x=".75" y=".75" width="46.5" height="46.5" rx="11.25" fill="#fff" stroke="${BRAND.edge}" stroke-width="1.5"/>` : `<rect width="48" height="48" rx="12" fill="#fff"/>`}<path d="${MARK.corners}" fill="none" stroke="${BRAND.color}" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>${r(MARK.top)}${r(MARK.leg)}</svg>`;
}
