import type { PostgrestError } from "@supabase/supabase-js";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const LIMIT_LABEL: Record<string, (n: string) => string> = {
  max_dishes: (n) => `Votre formule permet ${n} plats maximum. Contactez-nous sur WhatsApp si vous avez besoin de plus.`,
  max_photos: (n) => `Votre formule permet ${n} photos maximum. Contactez-nous sur WhatsApp si vous avez besoin de plus.`,
  max_members: (n) => `Votre formule permet ${n} membre${n === "1" ? "" : "s"} d'équipe. Contactez-nous sur WhatsApp si vous avez besoin de plus.`,
  max_branches: (n) => `Votre formule permet ${n} établissement${n === "1" ? "" : "s"}. Contactez-nous sur WhatsApp si vous avez besoin de plus.`,
  max_table_codes: (n) => n === "0"
    ? "Les QR codes par table ne sont pas inclus dans votre formule."
    : `Votre formule permet ${n} QR codes de table maximum.`,
};

/** Turn a database error into a short French message an owner understands. */
export function friendlyError(e: Pick<PostgrestError, "code" | "message"> | Error | null | undefined): string {
  if (!e) return "Une erreur est survenue. Réessayez.";
  const msg = e.message ?? "";
  const code = "code" in e ? e.code : undefined;
  const limit = /plan_limit:(\w+):(\d+)/.exec(msg);
  if (limit) return LIMIT_LABEL[limit[1]!]?.(limit[2]!) ?? "Limite de votre formule atteinte.";
  if (/invitation_not_found/.test(msg)) return "Cette invitation n'existe pas.";
  if (/invitation_used/.test(msg)) return "Cette invitation a déjà été utilisée.";
  if (/invitation_expired/.test(msg)) return "Cette invitation a expiré. Demandez-en une nouvelle.";
  if (/invitation_wrong_user/.test(msg)) return "Cette invitation a été envoyée à un autre e-mail ou numéro. Connectez-vous avec celui-ci.";
  if (code === "42501") return "Vous n'avez pas les droits pour cette action.";
  if (code === "23505" && /slug/.test(msg)) return "Ce lien est déjà utilisé par un autre restaurant.";
  if (code === "23505") return "Cet élément existe déjà.";
  if (code === "23514" && /slug/.test(msg)) return "Ce lien n'est pas valide ou est réservé. Utilisez des lettres, chiffres et tirets.";
  if (code === "23514" && /owner/.test(msg)) return "Le restaurant doit garder au moins un propriétaire.";
  if (code === "23514") return "Une des valeurs n'est pas valide.";
  if (/fetch failed|network/i.test(msg)) return "Connexion impossible. Vérifiez votre internet et réessayez.";
  return "Une erreur est survenue. Réessayez.";
}

export const ok = <T,>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = (error: string): ActionResult<never> => ({ ok: false, error });
