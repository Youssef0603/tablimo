import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { buildStandsPdf } from "@/lib/qr-pdf";

describe("QR stand PDF", () => {
  it("creates one A6 page per table, plus the generic stand", async () => {
    const bytes = await buildStandsPdf({
      restaurantName: "Chez Tantie Awa", accentColor: "#D35400",
      menuUrl: "https://tablimo.com/chez-tantie-awa", displayUrl: "tablimo.com/chez-tantie-awa",
      tables: [null, "1", "2", "TERRASSE"], format: "a6", hasWhatsapp: true,
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(4);
    const { width, height } = doc.getPage(0).getSize();
    expect(Math.round(width)).toBe(298); // 105 mm
    expect(Math.round(height)).toBe(420); // 148 mm
  });
  it("supports A5 and names with characters outside Latin-1", async () => {
    const bytes = await buildStandsPdf({
      restaurantName: "Le Cèdre — مطعم 🍽️", accentColor: "#1F6F50",
      menuUrl: "https://tablimo.com/le-cedre", displayUrl: "tablimo.com/le-cedre", tables: [null], format: "a5",
    });
    const doc = await PDFDocument.load(bytes);
    expect(Math.round(doc.getPage(0).getSize().width)).toBe(420);
  });
});
