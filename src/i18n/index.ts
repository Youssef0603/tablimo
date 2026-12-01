import type { UiLocale } from "@/config/site";
import admin from "./dict/admin";
import common from "./dict/common";
import menuEditor from "./dict/menu-editor";
import settings from "./dict/settings";

/**
 * UI dictionaries (owner dashboard, sign-in, platform admin). French, English and Arabic.
 * Each area has its own file in ./dict with `{ fr, en, ar }`; English and Arabic are typed as `typeof fr`
 * so a missing translation is a type error.
 */
export const dicts = {
  fr: { ...common.fr, menuEditor: menuEditor.fr, settings: settings.fr, admin: admin.fr },
  en: { ...common.en, menuEditor: menuEditor.en, settings: settings.en, admin: admin.en },
  ar: { ...common.ar, menuEditor: menuEditor.ar, settings: settings.ar, admin: admin.ar },
} satisfies Record<UiLocale, unknown>;

export type Dict = (typeof dicts)["fr"];
export const dictFor = (l: UiLocale): Dict => dicts[l] as Dict;
