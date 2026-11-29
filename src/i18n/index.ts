import type { UiLocale } from "@/config/site";
import common from "./dict/common";
import menuEditor from "./dict/menu-editor";
import settings from "./dict/settings";

/**
 * Owner-side UI dictionaries (dashboard, sign-in, onboarding). French + Arabic.
 * Each area has its own file in ./dict with `{ fr, ar }`; Arabic is typed as `typeof fr`
 * so a missing translation is a type error.
 */
export const dicts = {
  fr: { ...common.fr, menuEditor: menuEditor.fr, settings: settings.fr },
  ar: { ...common.ar, menuEditor: menuEditor.ar, settings: settings.ar },
} satisfies Record<UiLocale, unknown>;

export type Dict = (typeof dicts)["fr"];
export const dictFor = (l: UiLocale): Dict => dicts[l] as Dict;
