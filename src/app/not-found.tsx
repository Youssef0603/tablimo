import { ButtonLink, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <EmptyState icon="🧭" title="Page introuvable" description="Le lien est peut-être incorrect." action={<ButtonLink href="/" variant="secondary">Accueil</ButtonLink>} />
    </main>
  );
}
