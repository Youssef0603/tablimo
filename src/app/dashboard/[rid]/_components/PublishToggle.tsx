"use client";
import { useState } from "react";
import { Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { updateRestaurant } from "@/server/actions/restaurant";

export function PublishToggle({ rid, published }: { rid: string; published: boolean }) {
  const [value, setValue] = useState(published);
  const { run, pending } = useAction();
  const t = useT();
  return (
    <Toggle
      hideLabel
      label={t.publishSwitch}
      checked={value}
      disabled={pending}
      onChange={async (v) => {
        setValue(v);
        const res = await run(() => updateRestaurant(rid, { published: v }), { success: v ? t.published : t.unpublished });
        if (!res.ok) setValue(!v);
      }}
    />
  );
}
