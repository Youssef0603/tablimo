import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink, Card, EmptyState, ToastProvider } from "@/components/ui";
import { UiLocaleRoot } from "@/i18n/client";
import { getT, getUiLocale } from "@/i18n/server";
import { createUserClient } from "@/server/db/clients";
import { AcceptButton } from "./accept";

export const metadata: Metadata = { title: "Invitation", robots: { index: false } };

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(`/invitation/${token}`)}`);
  const [t, locale] = await Promise.all([getT(), getUiLocale()]);
  const { data } = await supabase.rpc("invitation_preview", { p_token: token });
  const inv = data as { restaurant: string; role: "owner" | "manager" | "editor"; expired: boolean; used: boolean } | null;
  const i = t.invitation;
  return (
    <UiLocaleRoot locale={locale}>
      <ToastProvider>
        <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5">
          <Card>
            {!inv ? <EmptyState icon="✉️" title={i.notFound} action={<ButtonLink href="/dashboard" variant="secondary">{i.mySpace}</ButtonLink>} />
              : inv.used ? <EmptyState icon="✓" title={i.used} action={<ButtonLink href="/dashboard">{i.mySpace}</ButtonLink>} />
              : inv.expired ? <EmptyState icon="⏰" title={i.expired} description={i.expiredHint} />
              : <EmptyState icon="👋" title={i.join(inv.restaurant)} description={i.asRole(t.roles[inv.role])} action={<AcceptButton token={token} />} />}
          </Card>
        </main>
      </ToastProvider>
    </UiLocaleRoot>
  );
}
