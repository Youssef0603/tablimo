import { describe, expect, it } from "vitest";
import { buildOrderMessage, mapsLinkFor, whatsappUrl } from "@/lib/whatsapp";
import { imageKey, imageSrcSet } from "@/lib/images";
import { normalizeSearch } from "@/lib/text";
import { tr } from "@/lib/i18n";

describe("WhatsApp order", () => {
  it("builds a French message with quantities, variants, total and table", () => {
    const msg = buildOrderMessage("Chez Tantie Awa", [
      { name: "Poulet braisé", variant: "Entier", unitPrice: 7000, qty: 2 },
      { name: "Garba", unitPrice: 1000, qty: 1 },
    ], "12");
    expect(msg).toBe([
      "Bonjour Chez Tantie Awa ! Je souhaite commander :", "",
      "• 2 × Poulet braisé (Entier) — 14 000 FCFA",
      "• 1 × Garba — 1 000 FCFA", "",
      "Total estimé : 15 000 FCFA",
      "Table : 12", "", "Merci !",
    ].join("\n"));
  });
  it("adds the customer's name, address and Maps link", () => {
    const msg = buildOrderMessage("Balady", [{ name: "Falafel", unitPrice: 3000, qty: 2 }], null,
      { name: " Koffi ", address: "Angré 8e tranche, près de la pharmacie", maps: "https://maps.google.com/?q=5.400000,-3.990000" });
    expect(msg).toContain("Nom : Koffi\nAdresse : Angré 8e tranche, près de la pharmacie\nPosition : https://maps.google.com/?q=5.400000,-3.990000\n\nMerci !");
  });
  it("skips empty customer fields", () => {
    const msg = buildOrderMessage("Balady", [{ name: "Falafel", unitPrice: 3000, qty: 1 }], "4", { name: "Awa", address: "  ", maps: null });
    expect(msg).toContain("Table : 4\n\nNom : Awa\n\nMerci !");
    expect(msg).not.toContain("Adresse");
  });
  it("builds a Maps link from a GPS position", () => {
    expect(mapsLinkFor(5.3599517, -4.0082563)).toBe("https://maps.google.com/?q=5.359952,-4.008256");
  });
  it("omits the total when a price is missing", () => {
    expect(buildOrderMessage("X", [{ name: "Plat", unitPrice: null, qty: 1 }])).not.toContain("Total");
  });
  it("builds wa.me links", () => {
    expect(whatsappUrl("+2250707112233", "Bonjour & merci")).toBe("https://wa.me/2250707112233?text=Bonjour%20%26%20merci");
  });
});

describe("misc helpers", () => {
  it("derives image sizes", () => {
    expect(imageKey("r/dish/abc/800.webp", 400)).toBe("r/dish/abc/400.webp");
    expect(imageSrcSet("r/dish/abc/800.webp")).toContain("/r/dish/abc/1200.webp 1200w");
  });
  it("search ignores accents and case", () => {
    expect(normalizeSearch("Kédjénou de POULET")).toContain("kedjenou");
  });
  it("translation falls back to French", () => {
    expect(tr({ name_fr: "Garba", name_en: null }, "name", "en")).toBe("Garba");
    expect(tr({ name_fr: "Garba", name_en: "Garba EN" }, "name", "en")).toBe("Garba EN");
  });
});

describe("Arabic", () => {
  it("translation picks Arabic and falls back to French", () => {
    expect(tr({ name_fr: "Houmous", name_ar: "حمّص" }, "name", "ar")).toBe("حمّص");
    expect(tr({ name_fr: "Houmous", name_ar: null }, "name", "ar")).toBe("Houmous");
  });
  it("search ignores Arabic diacritics (tashkeel)", () => {
    expect(normalizeSearch("حمّص")).toBe(normalizeSearch("حمص"));
  });
});
