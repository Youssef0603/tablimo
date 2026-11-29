import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui";
import { atLeast, type Role } from "@/server/services/restaurant-context";

export function RequireRole({ role, min, children }: { role: Role; min: Role; children: ReactNode }) {
  if (atLeast(role, min)) return <>{children}</>;
  return <EmptyState icon="🔒" title="Accès réservé" description={min === "owner" ? "Seul le propriétaire peut gérer cette section." : "Seuls le propriétaire et les gérants peuvent modifier ces réglages."} />;
}
