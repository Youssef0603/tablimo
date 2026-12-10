import type { UiLocale } from "@/config/site";

/**
 * Server actions answer in French (one source of truth, also used by the API / future app).
 * The owner's screen shows them in their language. Unknown messages fall back to a generic
 * error in that language rather than showing French to an English- or Arabic-speaking owner.
 */
const AR: Record<string, string> = {
  "Indiquez le téléphone du propriétaire.": "أدخل رقم هاتف المالك.",
  "Impossible de créer le compte du propriétaire.": "تعذّر إنشاء حساب المالك.",
  "Impossible de réinitialiser le mot de passe.": "تعذّرت إعادة تعيين كلمة المرور.",
  "Numéro WhatsApp invalide.": "رقم واتساب غير صالح.",
  "Paiement invalide.": "دفعة غير صالحة.",
  "Le prix doit être supérieur à 0.": "يجب أن يكون السعر أكبر من 0.",
  "Ce lien est déjà utilisé par un autre restaurant.": "هذا الرابط مستخدم من مطعم آخر.",
  "Ce lien n'est pas valide ou est réservé. Utilisez des lettres, chiffres et tirets.": "هذا الرابط غير صالح أو محجوز. استخدم أحرفاً لاتينية وأرقاماً وشرطات.",
  "Cet élément existe déjà.": "هذا العنصر موجود بالفعل.",
  "Chemin d'image invalide.": "مسار الصورة غير صالح.",
  "Connexion impossible. Vérifiez votre internet et réessayez.": "تعذّر الاتصال. تحقق من الإنترنت وحاول مجدداً.",
  "E-mail invalide.": "البريد الإلكتروني غير صالح.",
  "Entrez un e-mail ou un numéro ivoirien à 10 chiffres.": "أدخل بريداً إلكترونياً أو رقماً إيفوارياً من 10 أرقام.",
  "Fichier invalide.": "الملف غير صالح.",
  "Horaires invalides.": "أوقات العمل غير صالحة.",
  "Indiquez un prix (ou des variantes avec prix).": "أدخل سعراً (أو خيارات بأسعار).",
  "L'heure d'ouverture et de fermeture ne peuvent pas être identiques.": "لا يمكن أن يتطابق وقت الفتح ووقت الإغلاق.",
  "Le nom du plat est requis": "اسم الطبق مطلوب",
  "Le restaurant doit garder au moins un propriétaire.": "يجب أن يبقى للمطعم مالك واحد على الأقل.",
  "Les QR codes par table ne sont pas inclus dans votre formule.": "رموز QR لكل طاولة غير مشمولة في باقتك.",
  "Lien Google Maps invalide": "رابط خرائط Google غير صالح",
  "Limite de votre formule atteinte.": "تم بلوغ حد باقتك.",
  "Nom de la variante requis": "اسم الخيار مطلوب",
  "Nom du restaurant requis": "اسم المطعم مطلوب",
  "Nom requis": "الاسم مطلوب",
  "Nom trop court": "الاسم قصير جداً",
  "Numéro invalide : 10 chiffres, ex. 07 07 12 34 56.": "رقم غير صالح: 10 أرقام، مثال 07 07 12 34 56.",
  "Ordre invalide.": "ترتيب غير صالح.",
  "Prix invalide.": "سعر غير صالح.",
  "Restaurant introuvable ou accès refusé.": "المطعم غير موجود أو الوصول مرفوض.",
  "Session expirée. Reconnectez-vous.": "انتهت الجلسة. سجّل الدخول من جديد.",
  "Seuls le propriétaire et les gérants peuvent modifier ces informations.": "المالك والمديرون فقط يمكنهم تعديل هذه المعلومات.",
  "Seuls le propriétaire et les gérants peuvent modifier le lien.": "المالك والمديرون فقط يمكنهم تعديل الرابط.",
  "Titre requis": "العنوان مطلوب",
  "Collez un lien Google Maps (https://maps.app.goo.gl/…).": "الصق رابط خرائط Google (https://maps.app.goo.gl/…).",
  "Modification invalide.": "تعديل غير صالح.",
  "Établissement introuvable.": "الفرع غير موجود.",
  "Indiquez le prix de la formule.": "أدخل سعر الوجبة.",
  "Une des valeurs n'est pas valide.": "إحدى القيم غير صالحة.",
  "Une erreur est survenue. Réessayez.": "حدث خطأ. حاول مجدداً.",
  "Utilisez des lettres, chiffres ou tirets (ex. 12, T4, TERRASSE).": "استخدم أحرفاً لاتينية أو أرقاماً أو شرطات (مثال: 12، T4، TERRASSE).",
  "Vous n'avez pas les droits pour cette action.": "ليست لديك صلاحية لهذا الإجراء.",
  "Vous êtes hors ligne. Reconnectez-vous puis réessayez.": "أنت غير متصل. أعد الاتصال ثم حاول مجدداً.",
};

const AR_PATTERNS: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^Votre formule permet (\d+) plats maximum/, (m) => `تسمح باقتك بـ ${m[1]} طبقاً كحد أقصى. تواصل معنا عبر واتساب إذا احتجت المزيد.`],
  [/^Votre formule permet (\d+) photos maximum/, (m) => `تسمح باقتك بـ ${m[1]} صورة كحد أقصى. تواصل معنا عبر واتساب إذا احتجت المزيد.`],
  [/^Votre formule permet (\d+) établissements?/, (m) => `تسمح باقتك بـ ${m[1]} فرع. تواصل معنا عبر واتساب إذا احتجت المزيد.`],
  [/^Votre formule permet (\d+) QR codes de table/, (m) => `تسمح باقتك بـ ${m[1]} رمز QR للطاولات كحد أقصى.`],
];

const EN: Record<string, string> = {
  "Indiquez le téléphone du propriétaire.": "Enter the owner's phone number.",
  "Impossible de créer le compte du propriétaire.": "Could not create the owner's account.",
  "Impossible de réinitialiser le mot de passe.": "Could not reset the password.",
  "Numéro WhatsApp invalide.": "Invalid WhatsApp number.",
  "Paiement invalide.": "Invalid payment.",
  "Le prix doit être supérieur à 0.": "The price must be greater than 0.",
  "Ce lien est déjà utilisé par un autre restaurant.": "This link is already used by another restaurant.",
  "Ce lien n'est pas valide ou est réservé. Utilisez des lettres, chiffres et tirets.": "This link is invalid or reserved. Use letters, numbers and hyphens.",
  "Cet élément existe déjà.": "This item already exists.",
  "Chemin d'image invalide.": "Invalid image path.",
  "Connexion impossible. Vérifiez votre internet et réessayez.": "Couldn't connect. Check your internet and try again.",
  "E-mail invalide.": "Invalid email.",
  "Entrez un e-mail ou un numéro ivoirien à 10 chiffres.": "Enter an email or a 10-digit Ivorian number.",
  "Fichier invalide.": "Invalid file.",
  "Horaires invalides.": "Invalid opening hours.",
  "Indiquez un prix (ou des variantes avec prix).": "Enter a price (or variants with prices).",
  "L'heure d'ouverture et de fermeture ne peuvent pas être identiques.": "Opening and closing times can't be the same.",
  "Le nom du plat est requis": "Dish name is required",
  "Le restaurant doit garder au moins un propriétaire.": "The restaurant must keep at least one owner.",
  "Les QR codes par table ne sont pas inclus dans votre formule.": "Per-table QR codes aren't included in your plan.",
  "Lien Google Maps invalide": "Invalid Google Maps link",
  "Limite de votre formule atteinte.": "Your plan's limit has been reached.",
  "Nom de la variante requis": "Variant name is required",
  "Nom du restaurant requis": "Restaurant name is required",
  "Nom requis": "Name is required",
  "Nom trop court": "Name is too short",
  "Numéro invalide : 10 chiffres, ex. 07 07 12 34 56.": "Invalid number: 10 digits, e.g. 07 07 12 34 56.",
  "Ordre invalide.": "Invalid order.",
  "Prix invalide.": "Invalid price.",
  "Restaurant introuvable ou accès refusé.": "Restaurant not found or access denied.",
  "Session expirée. Reconnectez-vous.": "Session expired. Please sign in again.",
  "Seuls le propriétaire et les gérants peuvent modifier ces informations.": "Only the owner and managers can change this information.",
  "Seuls le propriétaire et les gérants peuvent modifier le lien.": "Only the owner and managers can change the link.",
  "Titre requis": "Title is required",
  "Collez un lien Google Maps (https://maps.app.goo.gl/…).": "Paste a Google Maps link (https://maps.app.goo.gl/…).",
  "Modification invalide.": "Invalid change.",
  "Établissement introuvable.": "Location not found.",
  "Indiquez le prix de la formule.": "Enter the price of the set menu.",
  "Une des valeurs n'est pas valide.": "One of the values is invalid.",
  "Une erreur est survenue. Réessayez.": "Something went wrong. Please try again.",
  "Utilisez des lettres, chiffres ou tirets (ex. 12, T4, TERRASSE).": "Use letters, numbers or hyphens (e.g. 12, T4, TERRASSE).",
  "Vous n'avez pas les droits pour cette action.": "You don't have permission for this action.",
  "Vous êtes hors ligne. Reconnectez-vous puis réessayez.": "You're offline. Reconnect and try again.",
};

const EN_PATTERNS: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^Votre formule permet (\d+) plats maximum/, (m) => `Your plan allows up to ${m[1]} dishes. Contact us on WhatsApp if you need more.`],
  [/^Votre formule permet (\d+) photos maximum/, (m) => `Your plan allows up to ${m[1]} photos. Contact us on WhatsApp if you need more.`],
  [/^Votre formule permet (\d+) établissements?/, (m) => `Your plan allows ${m[1]} branch${m[1] === "1" ? "" : "es"}. Contact us on WhatsApp if you need more.`],
  [/^Votre formule permet (\d+) QR codes de table/, (m) => `Your plan allows up to ${m[1]} table QR codes.`],
];

const GENERIC_FR = "Une erreur est survenue. Réessayez.";

export function translateError(msg: string, locale: UiLocale): string {
  if (locale === "fr" || !msg) return msg;
  const map = locale === "en" ? EN : AR;
  const patterns = locale === "en" ? EN_PATTERNS : AR_PATTERNS;
  if (map[msg]) return map[msg];
  for (const [re, f] of patterns) {
    const m = re.exec(msg);
    if (m) return f(m);
  }
  return map[GENERIC_FR]!;
}
