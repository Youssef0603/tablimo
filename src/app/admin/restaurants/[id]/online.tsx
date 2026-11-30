"use client";
import { Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { setRestaurantPublished } from "@/server/actions/admin";

export function OnlineToggle({ rid, published }: { rid: string; published: boolean }) {
  const { run, pending } = useAction();
  return (
    <Toggle label="Menu en ligne" checked={published} disabled={pending}
      onChange={(v) => run(() => setRestaurantPublished(rid, v), { success: v ? "Menu publié" : "Menu retiré" })} />
  );
}
