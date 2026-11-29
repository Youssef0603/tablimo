/** Lowercase, strip accents — "Kédjénou" matches "kedjenou". */
export function normalizeSearch(s: string): string {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
