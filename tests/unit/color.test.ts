import { describe, expect, it } from "vitest";
import { accentTheme, contrast, hexToRgb } from "@/lib/color";

const ratio = (a: string, b: string) => contrast(hexToRgb(a)!, hexToRgb(b)!);

describe("accentTheme", () => {
  const samples = ["#E4572E", "#FFD400", "#00A86B", "#1E3A8A", "#FF69B4", "#FFFFFF", "#000000", "#7FB3D5", "bad"];
  it.each(samples)("is accessible for %s", (hex) => {
    const t = accentTheme(hex);
    expect(ratio(t.accent, t.onAccent)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t.accentText, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t.accentText, t.accentSoft)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(samples)("dark theme is accessible for %s", (hex) => {
    const t = accentTheme(hex, "dark");
    expect(ratio(t.accent, t.onAccent)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t.accentText, "#161618")).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t.accentText, t.accentSoft)).toBeGreaterThanOrEqual(4.5);
  });
  it("keeps the owner's colour as fill when it already passes", () => {
    expect(accentTheme("#1E3A8A").accent).toBe("#1e3a8a");
    expect(accentTheme("#FFD400").onAccent).toBe("#000000");
  });
});
