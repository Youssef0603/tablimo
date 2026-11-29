import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink, Card, EmptyState, ToastProvider } from "@/components/ui";
import { createUserClient } from "@/server/db/clients";
import { AcceptButton } from "./accept";

export const metadata: Metadata = { title: "Invitation", robots: { index: false } };
const ROLE = { owner: "propriétaire", manager: "gérant", editor: "éditeur" } as const;

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(`/invitation/${token}`)}`);
  const { data } = await supabase.rpc("invitation_preview", { p_token: token });
  const inv = data as { restaurant: string; role: keyof typeof ROLE; expired: boolean; used: boolean } | null;
  return (
    <ToastProvider>
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5">
        <Card>
          {!inv ? <EmptyState icon="✉️" title="Invitation introuvable" action={<ButtonLink href="/dashboard" variant="secondary">Mon espace</ButtonLink>} />
            : inv.used ? <EmptyState icon="✓" title="Invitation déjà utilisée" action={<ButtonLink href="/dashboard">Mon espace</ButtonLink>} />
            : inv.expired ? <EmptyState icon="⏰" title="Invitation expirée" description="Demandez un nouveau lien au propriétaire du restaurant." />
            : <EmptyState icon="👋" title={`Rejoindre ${inv.restaurant}`} description={`Vous êtes invité(e) comme ${ROLE[inv.role]}.`} action={<AcceptButton token={token} />} />}
        </Card>
      </main>
    </ToastProvider>
  );
}
