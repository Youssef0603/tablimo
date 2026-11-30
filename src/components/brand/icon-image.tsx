import { BRAND, MARK, MARK_VIEWBOX } from "./mark";

/** The mark for next/og ImageResponse (favicons, app icons). `inset` keeps a safe zone for maskable icons. */
export function IconImage({ size, rounded, inset = 0 }: { size: number; rounded?: boolean; inset?: number }) {
  const inner = size - inset * 2;
  return (
    <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: BRAND.color, borderRadius: rounded ? size * 0.22 : 0 }}>
      <svg width={inner} height={inner} viewBox={MARK_VIEWBOX}>
        <path d={MARK.corners} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={3} strokeLinecap="round" />
        <rect {...MARK.top} fill="#fff" />
        <rect {...MARK.leg} fill="#fff" />
      </svg>
    </div>
  );
}
