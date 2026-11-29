import "server-only";
import type { createUserClient } from "@/server/db/clients";

type SB = Awaited<ReturnType<typeof createUserClient>>;
export interface SubscriptionState { active: boolean; paid_until: string | null; in_grace: boolean; grace_days: number; daysLeft: number | null }

export async function loadSubscription(supabase: SB, rid: string): Promise<SubscriptionState> {
  const { data } = await supabase.rpc("subscription_state", { rid });
  const s = (data ?? { active: false, paid_until: null, in_grace: false, grace_days: 3 }) as Omit<SubscriptionState, "daysLeft">;
  const daysLeft = s.paid_until ? Math.round((new Date(`${s.paid_until}T00:00:00Z`).getTime() - new Date(new Date().toISOString().slice(0, 10)).getTime()) / 864e5) : null;
  return { ...s, daysLeft };
}

export const frDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
