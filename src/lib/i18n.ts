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
  yourDetails: "Vos informations", yourName: "Votre nom", yourNamePh: "Ex. : Koffi",
  yourAddress: "Où êtes-vous ?", yourAddressPh: "Quartier, rue, repère (ex. : Angré 8e tranche, près de la pharmacie)",
  mapsLink: "Lien Google Maps (facultatif)", mapsLinkPh: "Collez votre lien Google Maps", useMyLocation: "Utiliser ma position actuelle",
  locating: "Recherche de votre position…", locationError: "Position introuvable. Collez un lien Google Maps ou décrivez l'adresse.",
  atTable: (t: string) => `Vous êtes à la table ${t}.`, fillRequired: "Indiquez votre nom et votre adresse pour commander.", fillName: "Indiquez votre nom pour commander.",
  detailsSaved: "Gardé sur ce téléphone pour vos prochaines commandes.",
  hours: "Horaires", closed: "Fermé", branches: "Nos adresses", chooseBranch: "Choisissez votre restaurant", branchHint: "Adresse, horaires et commandes WhatsApp de ce restaurant.", thisBranch: "Sélectionné",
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
  yourDetails: "Your details", yourName: "Your name", yourNamePh: "E.g. Koffi",
  yourAddress: "Where are you?", yourAddressPh: "Area, street, landmark (e.g. Angré 8th section, near the pharmacy)",
  mapsLink: "Google Maps link (optional)", mapsLinkPh: "Paste your Google Maps link", useMyLocation: "Use my current location",
  locating: "Finding your location…", locationError: "Location not found. Paste a Google Maps link or describe the address.",
  atTable: (t) => `You are at table ${t}.`, fillRequired: "Enter your name and address to order.", fillName: "Enter your name to order.",
  detailsSaved: "Kept on this phone for your next orders.",
  hours: "Opening hours", closed: "Closed", branches: "Our locations", chooseBranch: "Choose your location", branchHint: "Address, opening hours and WhatsApp orders for this location.", thisBranch: "Selected",
  popular: "Most popular", todayBadge: "Today", viewSelection: "View my selection",
  choose: "Choose", required: "Required", addPrice: (p) => `Add · ${p}`, inSelection: (n) => `${n} in your selection`,
  address: "Address", seeHours: "See opening hours", whatsapp: "WhatsApp", quickAdd: (name) => `Add ${name}`, poweredBy: "Menu made with", createYours: "Create yours",
  categories: "Categories", close: "Close", language: "Language", added: "Added to your selection",
  emptyMenu: "Menu coming soon", emptyMenuHint: "This restaurant is preparing its menu. Check back soon!",
  offline: "You are offline. This menu may be out of date.",
  days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
};

const ar: typeof fr = {
  openNow: "مفتوح", closedNow: "مغلق", closesAt: (t) => `حتى ${t}`,
  opensAt: (t, day) => `يفتح ${day} الساعة ${t}`, today: "اليوم", tomorrow: "غداً",
  call: "اتصال", directions: "الاتجاهات", share: "مشاركة", linkCopied: "تم نسخ الرابط",
  search: "ابحث عن طبق", searchClose: "إغلاق البحث", noResults: (q) => `لا توجد أطباق لـ «${q}»`,
  noResultsHint: "جرّب كلمة أخرى.", specials: "طبق اليوم", soldOut: "نفد اليوم",
  from: "ابتداءً من", add: "إضافة", addToSelection: "أضف إلى اختياري", orderWhatsapp: "اطلب عبر واتساب",
  mySelection: "اختياري", items: (n) => (n === 1 ? "طبق واحد" : n === 2 ? "طبقان" : `${n} أطباق`), total: "المجموع التقديري",
  emptySelection: "اختيارك فارغ.", remove: "حذف", quantity: "الكمية", decrease: "إنقاص", increase: "زيادة",
  selectionHint: "يُرسَل طلبك إلى المطعم عبر واتساب. الدفع في المطعم.",
  yourDetails: "معلوماتك", yourName: "اسمك", yourNamePh: "مثال: كوفي",
  yourAddress: "أين أنت؟", yourAddressPh: "الحي، الشارع، علامة مميزة (مثال: قرب الصيدلية)",
  mapsLink: "رابط خرائط Google (اختياري)", mapsLinkPh: "الصق رابط موقعك على خرائط Google", useMyLocation: "استخدم موقعي الحالي",
  locating: "جارٍ تحديد موقعك…", locationError: "تعذّر تحديد الموقع. الصق رابط خرائط Google أو اكتب العنوان.",
  atTable: (t) => `أنت على الطاولة ${t}.`, fillRequired: "أدخل اسمك وعنوانك لإرسال الطلب.", fillName: "أدخل اسمك لإرسال الطلب.",
  detailsSaved: "تُحفظ على هذا الهاتف لطلباتك القادمة.",
  hours: "أوقات العمل", closed: "مغلق", branches: "فروعنا", chooseBranch: "اختر الفرع", branchHint: "العنوان وأوقات العمل وطلبات واتساب لهذا الفرع.", thisBranch: "محدد",
  popular: "الأكثر طلباً", todayBadge: "اليوم", viewSelection: "عرض اختياري",
  choose: "اختر", required: "إلزامي", addPrice: (p) => `أضف · ${p}`, inSelection: (n) => `${n} في اختيارك`,
  address: "العنوان", seeHours: "عرض أوقات العمل", whatsapp: "واتساب", quickAdd: (name) => `أضف ${name}`,
  poweredBy: "قائمة من", createYours: "أنشئ قائمتك",
  categories: "الأقسام", close: "إغلاق", language: "اللغة", added: "أُضيف إلى اختيارك",
  emptyMenu: "القائمة قريباً", emptyMenuHint: "يقوم المطعم بإعداد قائمته. عد لاحقاً!",
  offline: "أنت غير متصل. قد لا تكون القائمة محدّثة.",
  days: ["الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"],
};

export const menuStrings = { fr, en, ar } satisfies Record<Locale, typeof fr>;
export type MenuStrings = typeof fr;

/** Pick the translated field (`name_en`, `name_ar`…), falling back to French. */
export function tr<T extends object>(obj: T, field: string, locale: Locale): string {
  const o = obj as Record<string, unknown>;
  const v = locale !== "fr" ? (o[`${field}_${locale}`] as string | null | undefined) : null;
  return (v && v.trim()) || ((o[`${field}_fr`] as string | null | undefined) ?? "");
}
