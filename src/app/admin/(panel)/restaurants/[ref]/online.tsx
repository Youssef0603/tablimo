"use client";
import { Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { setRestaurantPublished } from "@/server/actions/admin";

export function OnlineToggle({ rid, published }: { rid: string; published: boolean }) {
  const { run, pending } = useAction();
  const t = useT().admin.overview;
  return (
    <Toggle label={t.onlineSwitch} checked={published} disabled={pending}
      onChange={(v) => run(() => setRestaurantPublished(rid, v), { success: v ? t.published : t.unpublished })} />
  );
}
