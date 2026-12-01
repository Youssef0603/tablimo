import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { friendlyError } from "@/server/services/errors";
import { translateError } from "@/i18n/errors";
import { dicts } from "@/i18n";

const GENERIC_AR = translateError("Une erreur est survenue. Réessayez.", "ar");

/** Every French message an owner can see from the server must have an Arabic translation. */
describe("server messages are translated to Arabic", () => {
  const dir = "src/server/actions";
  const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "admin.ts").map((f) => join(dir, f));
  files.push("src/server/services/errors.ts");
  const messages = new Set<string>();
  const patterns = [/fail\("([^"]+)"\)/g, /message: "([^"]+)"/g, /\.min\(\d+, "([^"]+)"\)/g, /\.regex\([^,]+, "([^"]+)"\)/g, /\.url\("([^"]+)"\)/g, /return "([^"]+)";/g];
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    for (const re of patterns) for (const m of src.matchAll(re)) messages.add(m[1]!);
  }
  const list = [...messages].filter((m) => /[a-zà-ÿ]{3}/i.test(m) && !m.startsWith("/") && !m.startsWith("plan_limit"));

  it("found the messages", () => expect(list.length).toBeGreaterThan(25));
  it.each(list)("%s", (msg) => {
    const en = translateError(msg, "en");
    expect(en, msg).not.toBe(msg); // translated, not left in French
    const ar = translateError(msg, "ar");
    expect(/[؀-ۿ]/.test(ar)).toBe(true);
    if (msg !== "Une erreur est survenue. Réessayez.") expect(ar).not.toBe(GENERIC_AR);
  });

  it("plan-limit messages with numbers", () => {
    for (const code of ["max_dishes", "max_photos", "max_branches", "max_table_codes"]) {
      const fr = friendlyError({ code: "P0001", message: `plan_limit:${code}:3` } as never);
      expect(translateError(fr, "ar")).toContain("3");
      expect(translateError(fr, "ar")).not.toBe(GENERIC_AR);
    }
  });

  it("French stays French", () => {
    expect(translateError("Prix invalide.", "fr")).toBe("Prix invalide.");
  });
});

describe("dictionaries", () => {
  function keys(o: unknown, prefix = ""): string[] {
    if (typeof o !== "object" || o === null) return [prefix];
    return Object.entries(o).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
  }
  it("Arabic has exactly the same keys as French", () => {
    expect(keys(dicts.ar).sort()).toEqual(keys(dicts.fr).sort());
    expect(keys(dicts.en).sort()).toEqual(keys(dicts.fr).sort());
  });
  // Placeholders of English input fields (keys ending in "En…"), payment brand names and the Intl locale tag may stay Latin.
  it("Arabic strings are actually Arabic", () => {
    const leaves: [string, unknown][] = [];
    const walk = (o: unknown, p: string) => {
      if (typeof o === "string") leaves.push([p, o]);
      else if (typeof o === "function") leaves.push([p, (o as (...a: unknown[]) => unknown)(1, "x", "y")]);
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, `${p}.${k}`);
    };
    walk(dicts.ar, "ar");
    const notArabic = leaves.filter(([p, v]) => typeof v === "string" && !/[؀-ۿ]/.test(v) && !/^ar\.lang\.(fr|en|ar)$/.test(p) && !/^ar\.admin\.(intl|billing\.methods\.(wave|orange_money|mtn_momo|moov_money))$/.test(p) && !/En(Placeholder)?$|PlaceholderEn$/.test(p) && !/^[\d\s.,:·/+✓FCFA%-]*$/.test(v));
    expect(notArabic.map(([p]) => p)).toEqual([]);
  });
});
