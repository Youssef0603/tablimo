import { describe, expect, it } from "vitest";
import { formatCIPhone, formatFCFA, normalizeCIPhone, waNumber } from "@/lib/format";

const n = (s: string) => s.replace(/ /g, " ");

describe("formatFCFA", () => {
  it("groups thousands with spaces", () => {
    expect(n(formatFCFA(6000))).toBe("6 000 FCFA");
    expect(n(formatFCFA(500))).toBe("500 FCFA");
    expect(n(formatFCFA(1250000))).toBe("1 250 000 FCFA");
    expect(n(formatFCFA(0))).toBe("0 FCFA");
  });
  it("never wraps (uses non-breaking spaces)", () => {
    expect(formatFCFA(6000)).not.toContain(" ");
  });
});

describe("Ivorian phone numbers", () => {
  it("normalises common inputs", () => {
    for (const v of ["0707070707", "07 07 07 07 07", "+225 07 07 07 07 07", "002250707070707", "2250707070707"]) {
      expect(normalizeCIPhone(v)).toBe("+2250707070707");
    }
  });
  it("rejects invalid", () => {
    expect(normalizeCIPhone("12345")).toBeNull();
    expect(normalizeCIPhone("07070707")).toBeNull();
  });
  it("formats", () => {
    expect(formatCIPhone("+2250707070707")).toBe("+225 07 07 07 07 07");
    expect(waNumber("07 07 07 07 07")).toBe("2250707070707");
  });
});
