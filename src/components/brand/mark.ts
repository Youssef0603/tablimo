/**
 * Tablimo mark: a table-shaped "T" (tabletop + leg) inside QR-scan corners, on the brand colour.
 * Shared by the React logo, the app icons and the SVG files in /public/brand.
 */
export const BRAND = { color: "#C24A27", ink: "#0E0E10" } as const;
export const MARK_VIEWBOX = "0 0 48 48";
export const MARK = {
  corners: "M10 16v-4a2 2 0 0 1 2-2h4M32 10h4a2 2 0 0 1 2 2v4M38 32v4a2 2 0 0 1-2 2h-4M16 38h-4a2 2 0 0 1-2-2v-4",
  top: { x: 14.5, y: 16.5, width: 19, height: 5, rx: 2.5 },
  leg: { x: 21.5, y: 17, width: 5, height: 15.5, rx: 2.5 },
} as const;

/** The mark as a standalone SVG string (files, emails, printing). */
export function markSvg(size = 48): string {
  const r = (o: { x: number; y: number; width: number; height: number; rx: number }) =>
    `<rect x="${o.x}" y="${o.y}" width="${o.width}" height="${o.height}" rx="${o.rx}" fill="#fff"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${MARK_VIEWBOX}"><rect width="48" height="48" rx="12" fill="${BRAND.color}"/><path d="${MARK.corners}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>${r(MARK.top)}${r(MARK.leg)}</svg>`;
}
