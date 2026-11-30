import { describe, expect, it } from "vitest";
import { contrast, hexToRgb, menuTheme } from "@/lib/color";

const BACKGROUNDS = ["#FFFFFF", "#000000", "#808080", "#FF0000", "#FFD700", "#10241A", "#FFF8EC", "#3B82F6"];
const ACCENTS = ["#E4572E", "#FFEB3B", "#1C1A17", "#FFFFFF"];

describe("menu colours stay readable whatever the restaurant picks", () => {
  it.each(BACKGROUNDS)("background %s", (bg) => {
    for (const accent of ACCENTS) {
      const { vars } = menuTheme(accent, "light", bg);
      const ratio = (a: string, b: string) => contrast(hexToRgb(vars[a]!)!, hexToRgb(vars[b]!)!);
      expect(ratio("--ink", "--canvas")).toBeGreaterThanOrEqual(7);
      expect(ratio("--ink-muted", "--canvas")).toBeGreaterThanOrEqual(4.5);
      expect(ratio("--accent-text", "--canvas")).toBeGreaterThanOrEqual(4.4);
    }
  });
  it("keeps the standard light/dark menu without a custom background", () => {
    expect(menuTheme("#E4572E", "dark", null)).toMatchObject({ mode: "dark", background: null });
  });
});
