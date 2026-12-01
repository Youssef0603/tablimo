import type { Dict } from "@/i18n";

/** Readable label for an audit-log action code, in the admin's language. */
export const auditLabel = (t: Dict["admin"], action: string) => t.audit[action] ?? action;
