/** Accessible theming from a restaurant's accent colour. */

type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1]!;
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: RGB): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(rgb: RGB): number {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

export function contrast(a: RGB, b: RGB): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];
export const DEFAULT_ACCENT = "#E4572E";

export interface AccentTheme {
  /** Fill colour for buttons / chips. */
  accent: string;
  /** Text colour on top of `accent` (≥ 4.5:1). */
  onAccent: string;
  /** Accent usable as text/icons on white and on accentSoft (≥ 4.5:1). */
  accentText: string;
  /** Very light tint for backgrounds. */
  accentSoft: string;
}

/**
 * Build a theme that always meets WCAG AA, whatever colour the owner picks.
 * The fill keeps the owner's colour; text-on-white variant is darkened until it passes.
 */
export function accentTheme(input: string | null | undefined, mode: "light" | "dark" = "light"): AccentTheme {
  const base = hexToRgb(input ?? "") ?? hexToRgb(DEFAULT_ACCENT)!;
  let fill = base;
  let on = WHITE;
  if (contrast(base, WHITE) < 4.5) {
    // Prefer white text: darken the owner's colour slightly (≤ 30%) if that is enough.
    let t = 0.05;
    let cand = base;
    for (; t <= 0.3 && contrast(cand, WHITE) < 4.5; t += 0.05) cand = mix(base, BLACK, t);
    if (contrast(cand, WHITE) >= 4.5) fill = cand;
    else if (contrast(base, BLACK) >= 4.5) on = BLACK; // light colours (yellow…) keep dark text
    else {
      for (; t <= 1 && contrast(cand, WHITE) < 4.5; t += 0.05) cand = mix(base, BLACK, t);
      fill = cand;
    }
  }
  if (mode === "dark") {
    // Dark menus: soft tint is a deep version of the colour, text accent is lightened.
    const surface: RGB = [22, 22, 24];
    const soft = mix(base, surface, 0.8);
    let text = base;
    for (let t = 0.05; t <= 1 && contrast(text, soft) < 4.5; t += 0.05) text = mix(base, WHITE, t);
    return { accent: rgbToHex(fill), onAccent: rgbToHex(on), accentText: rgbToHex(text), accentSoft: rgbToHex(soft) };
  }
  // Text accent must stay readable on white AND on the soft tint (used for highlighted cards).
  const soft = mix(base, WHITE, 0.9);
  let text = base;
  for (let t = 0.05; t <= 1 && contrast(text, soft) < 4.5; t += 0.05) text = mix(base, BLACK, t);
  return { accent: rgbToHex(fill), onAccent: rgbToHex(on), accentText: rgbToHex(text), accentSoft: rgbToHex(soft) };
}
