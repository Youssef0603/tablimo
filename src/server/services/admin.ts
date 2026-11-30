import "server-only";
import { redirect } from "next/navigation";
import { requireSession } from "./session";

export async function requireAdminPage() {
  const s = await requireSession();
  if (!s.isPlatformAdmin) redirect("/admin/connexion");
  return s;
}
