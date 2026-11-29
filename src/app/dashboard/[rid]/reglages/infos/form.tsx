"use client";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { formatCIPhone } from "@/lib/format";
import { updateRestaurant } from "@/server/actions/restaurant";

type F = { name: string; tagline_fr: string; tagline_en: string; tagline_ar: string; cuisine: string; address: string; maps_url: string; phone: string; whatsapp: string };

export function InfoForm({ rid, initial }: { rid: string; initial: F }) {
  const t = useT();
  const s = t.settings.info;
  const [f, setF] = useState<F>({ ...initial, phone: initial.phone ? formatCIPhone(initial.phone) : "", whatsapp: initial.whatsapp ? formatCIPhone(initial.whatsapp) : "" });
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  const bind = (k: keyof F) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await run(() => updateRestaurant(rid, f), { success: s.saved });
    if (!res.ok) setError(res.error);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-8" noValidate>
      <Input label={s.name} {...bind("name")} maxLength={80} />
      <Input label={s.tagline} {...bind("tagline_fr")} placeholder={s.taglinePlaceholder} maxLength={120} />
      <Input label={s.taglineEn} {...bind("tagline_en")} lang="en" dir="ltr" maxLength={120} />
      <Input label={s.taglineAr} {...bind("tagline_ar")} lang="ar" dir="rtl" placeholder="الطعم الأصيل للماكي" maxLength={120} />
      <Input label={s.cuisine} {...bind("cuisine")} placeholder={s.cuisinePlaceholder} maxLength={60} />
      <Input label={s.whatsapp} type="tel" inputMode="tel" dir="ltr" {...bind("whatsapp")} placeholder="07 07 12 34 56" hint={s.whatsappHint} />
      <Input label={s.phone} type="tel" inputMode="tel" dir="ltr" {...bind("phone")} placeholder="27 22 12 34 56" />
      <Input label={s.address} {...bind("address")} placeholder={s.addressPlaceholder} maxLength={200} />
      <Input label={s.maps} type="url" inputMode="url" dir="ltr" {...bind("maps_url")} placeholder="https://maps.app.goo.gl/…" hint={s.mapsHint} />
      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
      <Button type="submit" size="lg" block loading={pending}>{t.save}</Button>
    </form>
  );
}
