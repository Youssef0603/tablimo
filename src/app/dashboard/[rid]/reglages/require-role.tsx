import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui";
import { getT } from "@/i18n/server";
import { atLeast, type Role } from "@/server/services/restaurant-context";

export async function RequireRole({ role, min, children }: { role: Role; min: Role; children: ReactNode }) {
  if (atLeast(role, min)) return <>{children}</>;
  const t = await getT();
  return <EmptyState icon="🔒" title={t.restricted.title} description={min === "owner" ? t.restricted.owner : t.restricted.manager} />;
}
