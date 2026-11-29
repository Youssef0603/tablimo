import type { Locale } from "@/config/site";

const fr = {
  openNow: "Ouvert", closedNow: "Fermé", closesAt: (t: string) => `jusqu'à ${t}`,
  opensAt: (t: string, day: string) => `ouvre ${day} à ${t}`, today: "aujourd'hui", tomorrow: "demain",
  call: "Appeler", directions: "Itinéraire", share: "Partager", linkCopied: "Lien copié",
  search: "Rechercher un plat", searchClose: "Fermer la recherche", noResults: (q: string) => `Aucun plat pour « ${q} »`,
  noResultsHint: "Essayez un autre mot.", specials: "Menu du jour", soldOut: "Épuisé aujourd'hui",
  from: "à partir de", add: "Ajouter", addToSelection: "Ajouter à ma sélection", orderWhatsapp: "Commander sur WhatsApp",
  mySelection: "Ma sélection", items: (n: number) => `${n} article${n > 1 ? "s" : ""}`, total: "Total estimé",
  emptySelection: "Votre sélection est vide.", remove: "Retirer", quantity: "Quantité", decrease: "Diminuer", increase: "Augmenter",
  selectionHint: "Votre commande est envoyée au restaurant sur WhatsApp. Vous payez sur place.",
  hours: "Horaires", closed: "Fermé", branches: "Nos adresses",
  popular: "Les plus demandés", todayBadge: "Aujourd'hui", viewSelection: "Voir ma sélection",
  choose: "Choisissez", required: "Obligatoire", addPrice: (p: string) => `Ajouter · ${p}`, inSelection: (n: number) => `${n} dans votre sélection`,
  address: "Adresse", seeHours: "Voir les horaires", whatsapp: "WhatsApp", quickAdd: (name: string) => `Ajouter ${name}`, poweredBy: "Menu créé avec", createYours: "Créez le vôtre",
  categories: "Catégories", close: "Fermer", language: "Langue", added: "Ajouté à votre sélection",
  emptyMenu: "Le menu arrive bientôt", emptyMenuHint: "Ce restaurant prépare son menu. Revenez un peu plus tard !",
  offline: "Vous êtes hors ligne. Le menu affiché peut ne pas être à jour.",
  days: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
};

const en: typeof fr = {
  openNow: "Open", closedNow: "Closed", closesAt: (t) => `until ${t}`,
  opensAt: (t, day) => `opens ${day} at ${t}`, today: "today", tomorrow: "tomorrow",
  call: "Call", directions: "Directions", share: "Share", linkCopied: "Link copied",
  search: "Search dishes", searchClose: "Close search", noResults: (q) => `No dishes for “${q}”`,
  noResultsHint: "Try another word.", specials: "Today's specials", soldOut: "Sold out today",
  from: "from", add: "Add", addToSelection: "Add to my selection", orderWhatsapp: "Order on WhatsApp",
  mySelection: "My selection", items: (n) => `${n} item${n > 1 ? "s" : ""}`, total: "Estimated total",
  emptySelection: "Your selection is empty.", remove: "Remove", quantity: "Quantity", decrease: "Decrease", increase: "Increase",
  selectionHint: "Your order is sent to the restaurant on WhatsApp. You pay on site.",
  hours: "Opening hours", closed: "Closed", branches: "Our locations",
  popular: "Most popular", todayBadge: "Today", viewSelection: "View my selection",
  choose: "Choose", required: "Required", addPrice: (p) => `Add · ${p}`, inSelection: (n) => `${n} in your selection`,
  address: "Address", seeHours: "See opening hours", whatsapp: "WhatsApp", quickAdd: (name) => `Add ${name}`, poweredBy: "Menu made with", createYours: "Create yours",
  categories: "Categories", close: "Close", language: "Language", added: "Added to your selection",
  emptyMenu: "Menu coming soon", emptyMenuHint: "This restaurant is preparing its menu. Check back soon!",
  offline: "You are offline. This menu may be out of date.",
  days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
};

export const menuStrings = { fr, en } satisfies Record<Locale, typeof fr>;
export type MenuStrings = typeof fr;

/** Pick the translated field, falling back to French. */
export function tr<T extends object>(obj: T, field: string, locale: Locale): string {
  const o = obj as Record<string, unknown>;
  const v = locale === "en" ? (o[`${field}_en`] as string | null | undefined) : null;
  return (v && v.trim()) || ((o[`${field}_fr`] as string | null | undefined) ?? "");
}
