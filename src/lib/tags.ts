import type { Locale } from "@/config/site";

export const DISH_TAGS = {
  popular: { fr: "Populaire", en: "Popular", ar: "الأكثر طلباً", icon: "★" },
  house: { fr: "Spécialité", en: "House special", ar: "تخصص البيت", icon: "◆" },
  new: { fr: "Nouveau", en: "New", ar: "جديد", icon: "✦" },
  spicy: { fr: "Pimenté", en: "Spicy", ar: "حار", icon: "🌶" },
  vegetarian: { fr: "Végétarien", en: "Vegetarian", ar: "نباتي", icon: "🌿" },
  vegan: { fr: "Vegan", en: "Vegan", ar: "نباتي صرف", icon: "🌱" },
  halal: { fr: "Halal", en: "Halal", ar: "حلال", icon: "☪" },
} as const;

export type DishTag = keyof typeof DISH_TAGS;

export function tagLabel(tag: string, locale: Locale) {
  const t = DISH_TAGS[tag as DishTag];
  return t ? { label: t[locale], icon: t.icon } : null;
}
