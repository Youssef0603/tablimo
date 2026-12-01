"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { IconCheck } from "@/components/icons";
import { Button, Input } from "@/components/ui";
import { site } from "@/config/site";
import { useT } from "@/i18n/client";
import { normalizeCIPhone } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { adminCheckSlug, adminCreateRestaurant } from "@/server/actions/admin";
import { AccessShare } from "../[ref]/access";
import { adminRestaurantPath } from "../../paths";
import { FormCard, FormSection } from "../../ui";

type F = { name: string; slug: string; whatsapp: string; ownerName: string; phone: string; email: string };

export function NewRestaurantForm() {
  const router = useRouter();
  const t = useT().admin;
  const tc = t.create;
  const [f, setF] = useState<F>({ name: "", slug: "", whatsapp: "", ownerName: "", phone: "", email: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<{ id: string; slug: string; password?: string } | null>(null);
  const [slugState, setSlugState] = useState<{ slug: string; available: boolean } | null>(null);
  const bind = (k: keyof F) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  const slug = slugify(f.slug || f.name);

  // Live check of the menu link, shortly after typing stops.
  useEffect(() => {
    if (slug.length < 3) { setSlugState(null); return; }
    const t = setTimeout(() => { adminCheckSlug(slug).then(setSlugState).catch(() => setSlugState(null)); }, 350);
    return () => clearTimeout(t);
  }, [slug]);

  const phoneOk = !f.phone.trim() || Boolean(normalizeCIPhone(f.phone));
  const waOk = !f.whatsapp.trim() || Boolean(normalizeCIPhone(f.whatsapp));
  const canSubmit = f.name.trim().length >= 2 && Boolean(normalizeCIPhone(f.phone)) && phoneOk && waOk && slugState?.available !== false;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const res = await adminCreateRestaurant({ name: f.name, slug, whatsapp: f.whatsapp || f.phone, email: f.email || null, phone: f.phone || null, fullName: f.ownerName || null });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setCreated(res.data);
  }

  if (created) {
    return (
      <FormCard footer={<Link href={adminRestaurantPath(created, "/menu")} className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-sm font-semibold text-canvas hover:opacity-90">{tc.fillMenu}</Link>}>
        <FormSection title={tc.created} hint={tc.createdHint}>
          <p className="flex items-center gap-2 font-semibold"><span className="grid size-6 place-items-center rounded-full bg-success text-white"><IconCheck size={14} strokeWidth={3} /></span>{f.name}</p>
          <p className="mt-1 text-sm text-ink-muted"><span dir="ltr">{site.domain}/{slugState?.slug ?? slug}</span></p>
        </FormSection>
        <FormSection title={tc.access} hint={created.password ? tc.accessOnce : tc.accessExisting}>
          {created.password ? (
            <div className="flex max-w-md flex-col gap-3">
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 rounded-lg border border-line bg-surface-muted/50 p-4 text-sm">
                <dt className="text-ink-muted">{t.phone}</dt><dd className="font-medium"><span dir="ltr">{f.phone}</span></dd>
                <dt className="text-ink-muted">{tc.password}</dt><dd className="font-mono font-semibold">{created.password}</dd>
              </dl>
              <AccessShare restaurant={f.name} owner={{ email: f.email || null, phone: normalizeCIPhone(f.phone) }} password={created.password}
                sendTo={normalizeCIPhone(f.phone) ?? normalizeCIPhone(f.whatsapp)} />
            </div>
          ) : <Link href={adminRestaurantPath(created)} className="text-sm font-medium underline">{tc.openSheet}</Link>}
        </FormSection>
      </FormCard>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <FormCard footer={<>
        {error && <p role="alert" className="me-auto text-sm font-medium text-danger">{error}</p>}
        <Button variant="secondary" size="sm" onClick={() => router.push("/admin")}>{t.cancel}</Button>
        <Button type="submit" size="sm" loading={loading} disabled={!canSubmit}>{tc.submit}</Button>
      </>}>
        <FormSection title={tc.restaurant} hint={tc.restaurantHint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={tc.restaurantName} {...bind("name")} placeholder="Maquis Chez Tantie Awa" maxLength={80} autoFocus />
            <Input label={tc.link} {...bind("slug")} placeholder={slugify(f.name) || "chez-tantie-awa"} dir="ltr" autoCapitalize="none" spellCheck={false}
              hint={slug ? <span dir="ltr">{site.domain}/<strong className="text-ink">{slug}</strong>{slugState && (slugState.available ? <span className="ms-2 text-success">{tc.available}</span> : <span className="ms-2 text-danger">{tc.taken}</span>)}</span> : tc.fromName} />
          </div>
        </FormSection>
        <FormSection title={tc.orders} hint={tc.ordersHint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={tc.whatsapp} type="tel" {...bind("whatsapp")} placeholder={f.phone || "07 07 12 34 56"} error={waOk ? undefined : t.invalidPhone} />
          </div>
        </FormSection>
        <FormSection title={tc.owner} hint={tc.ownerHint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t.name} {...bind("ownerName")} placeholder="Awa Koné" maxLength={80} />
            <Input label={t.phone} type="tel" {...bind("phone")} placeholder="07 07 12 34 56" error={phoneOk ? undefined : t.invalidPhone} />
          </div>
        </FormSection>
      </FormCard>
    </form>
  );
}
