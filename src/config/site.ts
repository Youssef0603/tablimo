/** Single place for product name + domain. Change here to rebrand. */
export const site = {
  name: process.env.NEXT_PUBLIC_SITE_NAME ?? "Tablimo",
  domain: process.env.NEXT_PUBLIC_SITE_DOMAIN ?? "tablimo.com",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  defaultLocale: "fr" as const,
  locales: ["fr", "en", "ar"] as const,
  currency: "FCFA",
  phoneCountryCode: "+225",
} as const;

export type Locale = (typeof site.locales)[number];

/** Languages of the owner dashboard / sign-in / landing (menus also support English). */
export const UI_LOCALES = ["fr", "en", "ar"] as const;
export type UiLocale = (typeof UI_LOCALES)[number];
export const UI_LOCALE_COOKIE = "tablimo_lang";

export const dirOf = (l: string): "rtl" | "ltr" => (l === "ar" ? "rtl" : "ltr");

/**
 * Top-level paths used by the app itself. A restaurant can never take one of
 * these as its slug (also enforced in the DB with a CHECK constraint).
 */
export const RESERVED_SLUGS = [
  "admin", "api", "app", "dashboard", "design", "login", "logout", "signup",
  "inscription", "connexion", "auth", "static", "_next", "public", "assets",
  "img", "images", "favicon.ico", "robots.txt", "sitemap.xml", "manifest.webmanifest",
  "offline", "settings", "help", "aide", "tarifs", "pricing", "about", "legal",
  "privacy", "terms", "www", "mail", "support", "status", "ar", "en", "fr",
] as const;

/** WhatsApp number of the Tablimo team (support, forgotten passwords, plan payments). */
export const SUPPORT_WHATSAPP = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "+2250748462058";

/** Where restaurants send subscription payments (manual in v1; admin records them). */
export const PAYMENT = {
  wave: process.env.NEXT_PUBLIC_PAYMENT_WAVE ?? process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "+2250700000000",
  /** Optional: shown to owners only when configured. */
  orangeMoney: process.env.NEXT_PUBLIC_PAYMENT_ORANGE_MONEY || null,
};
