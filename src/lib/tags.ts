import type { Locale } from "@/config/site";

export const DISH_TAGS = {
  popular: { fr: "Populaire", en: "Popular", icon: "★" },
  house: { fr: "Spécialité", en: "House special", icon: "◆" },
  new: { fr: "Nouveau", en: "New", icon: "✦" },
  spicy: { fr: "Pimenté", en: "Spicy", icon: "🌶" },
  vegetarian: { fr: "Végétarien", en: "Vegetarian", icon: "🌿" },
  vegan: { fr: "Vegan", en: "Vegan", icon: "🌱" },
  halal: { fr: "Halal", en: "Halal", icon: "☪" },
} as const;

export type DishTag = keyof typeof DISH_TAGS;

export function tagLabel(tag: string, locale: Locale) {
  const t = DISH_TAGS[tag as DishTag];
  return t ? { label: t[locale], icon: t.icon } : null;
}
