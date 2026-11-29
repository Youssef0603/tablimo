import "server-only";
import { cookies } from "next/headers";
import { UI_LOCALE_COOKIE, UI_LOCALES, type UiLocale } from "@/config/site";
import { dictFor } from "./index";

/** Owner UI language from the cookie (default French). Only used on owner pages, never on cached diner menus. */
export async function getUiLocale(): Promise<UiLocale> {
  const v = (await cookies()).get(UI_LOCALE_COOKIE)?.value;
  return (UI_LOCALES as readonly string[]).includes(v ?? "") ? (v as UiLocale) : "fr";
}

export async function getT() {
  return dictFor(await getUiLocale());
}
