import type { UiLocale } from "@/config/site";

/**
 * Server actions answer in French (one source of truth, also used by the API / future app).
 * The owner's screen shows them in their language. Unknown messages fall back to a generic
 * Arabic error rather than showing French to an Arabic-speaking owner.
 */
const AR: Record<string, string> = {
  "Ce lien est déjà utilisé par un autre restaurant.": "هذا الرابط مستخدم من مطعم آخر.",
  "Ce lien n'est pas valide ou est réservé. Utilisez des lettres, chiffres et tirets.": "هذا الرابط غير صالح أو محجوز. استخدم أحرفاً لاتينية وأرقاماً وشرطات.",
  "Cet élément existe déjà.": "هذا العنصر موجود بالفعل.",
  "Cette invitation a déjà été utilisée.": "تم استخدام هذه الدعوة مسبقاً.",
  "Cette invitation a expiré. Demandez-en une nouvelle.": "انتهت صلاحية هذه الدعوة. اطلب دعوة جديدة.",
  "Cette invitation a été envoyée à un autre e-mail ou numéro. Connectez-vous avec celui-ci.": "أُرسلت هذه الدعوة إلى بريد أو رقم آخر. سجّل الدخول به.",
  "Cette invitation n'existe pas.": "هذه الدعوة غير موجودة.",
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
  "Rôle invalide.": "دور غير صالح.",
  "Session expirée. Reconnectez-vous.": "انتهت الجلسة. سجّل الدخول من جديد.",
  "Seul le propriétaire peut modifier les rôles.": "المالك فقط يمكنه تعديل الأدوار.",
  "Seul le propriétaire peut retirer un membre.": "المالك فقط يمكنه إزالة عضو.",
  "Seuls le propriétaire et les gérants peuvent modifier ces informations.": "المالك والمديرون فقط يمكنهم تعديل هذه المعلومات.",
  "Seuls le propriétaire et les gérants peuvent modifier le lien.": "المالك والمديرون فقط يمكنهم تعديل الرابط.",
  "Titre requis": "العنوان مطلوب",
  "Une des valeurs n'est pas valide.": "إحدى القيم غير صالحة.",
  "Une erreur est survenue. Réessayez.": "حدث خطأ. حاول مجدداً.",
  "Utilisez des lettres, chiffres ou tirets (ex. 12, T4, TERRASSE).": "استخدم أحرفاً لاتينية أو أرقاماً أو شرطات (مثال: 12، T4، TERRASSE).",
  "Vous n'avez pas les droits pour cette action.": "ليست لديك صلاحية لهذا الإجراء.",
  "Vous êtes hors ligne. Reconnectez-vous puis réessayez.": "أنت غير متصل. أعد الاتصال ثم حاول مجدداً.",
};

const AR_PATTERNS: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^Votre formule permet (\d+) plats maximum/, (m) => `تسمح باقتك بـ ${m[1]} طبقاً كحد أقصى. تواصل معنا عبر واتساب إذا احتجت المزيد.`],
  [/^Votre formule permet (\d+) photos maximum/, (m) => `تسمح باقتك بـ ${m[1]} صورة كحد أقصى. تواصل معنا عبر واتساب إذا احتجت المزيد.`],
  [/^Votre formule permet (\d+) membres? d'équipe/, (m) => `تسمح باقتك بـ ${m[1]} عضو في الفريق. تواصل معنا عبر واتساب إذا احتجت المزيد.`],
  [/^Votre formule permet (\d+) établissements?/, (m) => `تسمح باقتك بـ ${m[1]} فرع. تواصل معنا عبر واتساب إذا احتجت المزيد.`],
  [/^Votre formule permet (\d+) QR codes de table/, (m) => `تسمح باقتك بـ ${m[1]} رمز QR للطاولات كحد أقصى.`],
];

export function translateError(msg: string, locale: UiLocale): string {
  if (locale === "fr" || !msg) return msg;
  if (AR[msg]) return AR[msg];
  for (const [re, f] of AR_PATTERNS) {
    const m = re.exec(msg);
    if (m) return f(m);
  }
  return AR["Une erreur est survenue. Réessayez."]!;
}
