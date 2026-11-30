import { BRAND, MARK, MARK_VIEWBOX } from "./mark";

/** The mark for next/og ImageResponse (favicons, app icons). `inset` keeps a safe zone for maskable icons. */
export function IconImage({ size, rounded, inset = 0 }: { size: number; rounded?: boolean; inset?: number }) {
  const inner = size - inset * 2;
  return (
    <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", borderRadius: rounded ? size * 0.22 : 0 }}>
      <svg width={inner} height={inner} viewBox={MARK_VIEWBOX}>
        <path d={MARK.corners} fill="none" stroke="rgba(194,74,39,0.45)" strokeWidth={3} strokeLinecap="round" />
        <rect {...MARK.top} fill={BRAND.color} />
        <rect {...MARK.leg} fill={BRAND.color} />
      </svg>
    </div>
  );
}
