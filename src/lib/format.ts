const NBSP = " ";

/** 6000 -> "6 000 FCFA" (non-breaking spaces so it never wraps). */
export function formatFCFA(amount: number): string {
  if (!Number.isFinite(amount)) return "";
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? "-" : "";
  const digits = Math.abs(rounded).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${sign}${digits}${NBSP}FCFA`;
}

/** Normalise an Ivorian phone number to E.164 (+225XXXXXXXXXX). Returns null if invalid. */
export function normalizeCIPhone(input: string): string | null {
  let d = input.replace(/[^\d+]/g, "");
  if (d.startsWith("00")) d = `+${d.slice(2)}`;
  if (d.startsWith("+225")) d = d.slice(4);
  else if (d.startsWith("225") && d.length === 13) d = d.slice(3);
  if (!/^\d{10}$/.test(d)) return null; // CI numbers are 10 digits since 2021
  return `+225${d}`;
}

/** "+2250707070707" -> "+225 07 07 07 07 07" */
export function formatCIPhone(e164: string): string {
  const n = normalizeCIPhone(e164);
  if (!n) return e164;
  const local = n.slice(4).match(/.{2}/g)!.join(" ");
  return `+225 ${local}`;
}

/** Digits only, for wa.me links. */
export function waNumber(e164: string): string {
  return (normalizeCIPhone(e164) ?? e164).replace(/\D/g, "");
}
