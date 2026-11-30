import { site } from "@/config/site";
import { normalizeCIPhone } from "./format";

/**
 * Password sign-in without any SMS/e-mail provider.
 * A phone number becomes a technical login e-mail (never used to send mail):
 * "+2250707112233" -> "p2250707112233@phone.tablimo.com".
 */
export function phoneAuthEmail(e164: string): string {
  return `p${e164.replace(/\D/g, "")}@phone.${site.domain}`;
}

export function isPhoneAuthEmail(email: string | null | undefined): boolean {
  return Boolean(email && /^p\d+@phone\./.test(email));
}

/** Resolve what the person typed (phone or e-mail) to the auth e-mail + the real phone if any. */
export function resolveLogin(input: string): { email: string; phone: string | null } | null {
  const v = input.trim();
  if (v.includes("@")) return /^\S+@\S+\.\S+$/.test(v) ? { email: v.toLowerCase(), phone: null } : null;
  const phone = normalizeCIPhone(v);
  return phone ? { email: phoneAuthEmail(phone), phone } : null;
}

/** The admin signs in with a plain username: "youssef" -> "youssef@admin.tablimo.com" (no mail is ever sent). */
export function adminLoginEmail(username: string): string {
  const v = username.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@admin.${site.domain}`;
}

export const MIN_PASSWORD = 8;
