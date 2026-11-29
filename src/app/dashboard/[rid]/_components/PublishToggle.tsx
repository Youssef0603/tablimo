"use client";
import { useState } from "react";
import { Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { updateRestaurant } from "@/server/actions/restaurant";

export function PublishToggle({ rid, published }: { rid: string; published: boolean }) {
  const [value, setValue] = useState(published);
  const { run, pending } = useAction();
  return (
    <Toggle
      hideLabel
      label="Menu en ligne"
      checked={value}
      disabled={pending}
      onChange={async (v) => {
        setValue(v);
        const res = await run(() => updateRestaurant(rid, { published: v }), { success: v ? "Menu publié 🎉" : "Menu retiré" });
        if (!res.ok) setValue(!v);
      }}
    />
  );
}
