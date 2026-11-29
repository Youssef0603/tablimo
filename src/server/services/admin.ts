import "server-only";
import { notFound } from "next/navigation";
import { requireSession } from "./session";

export async function requireAdminPage() {
  const s = await requireSession();
  if (!s.isPlatformAdmin) notFound();
  return s;
}
