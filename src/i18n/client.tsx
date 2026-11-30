"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { UI_LOCALE_COOKIE, type UiLocale } from "@/config/site";
import { cn } from "@/lib/cn";
import { dictFor } from "./index";
import { translateError } from "./errors";

const Ctx = createContext<UiLocale>("fr");

/** Sets the language + direction for an owner-side page tree (and <html> for assistive tech). */
export function UiLocaleRoot({ locale, children, className }: { locale: UiLocale; children: ReactNode; className?: string }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);
  return (
    <Ctx.Provider value={locale}>
      <div dir={locale === "ar" ? "rtl" : "ltr"} lang={locale} className={className}>{children}</div>
    </Ctx.Provider>
  );
}

export const useUiLocale = () => useContext(Ctx);
export const useT = () => dictFor(useContext(Ctx));
/** Server messages are written in French; show them in the owner's language. */
export function useErrorText() {
  const l = useContext(Ctx);
  return (msg: string) => translateError(msg, l);
}

export function setUiLocaleCookie(l: UiLocale) {
  document.cookie = `${UI_LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

/** Français | English | العربية switch. */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useUiLocale();
  const t = useT();
  const router = useRouter();
  return (
    <div role="group" aria-label={t.lang.label} dir="ltr" className={cn("inline-flex rounded-full bg-surface-muted p-1 text-sm font-semibold", className)}>
      {(["fr", "en", "ar"] as const).map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={locale === l}
          onClick={() => { setUiLocaleCookie(l); router.refresh(); }}
          className={cn("min-h-9 rounded-full px-3.5", locale === l ? "bg-surface text-ink shadow-card" : "text-ink-muted")}>
          {t.lang[l]}
        </button>
      ))}
    </div>
  );
}
