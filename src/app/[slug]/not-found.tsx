import { ButtonLink, EmptyState } from "@/components/ui";

export default function MenuNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <EmptyState
        icon="🍽️"
        title="Ce menu est introuvable"
        description="Le lien est peut-être incorrect, ou le restaurant n'a pas encore publié son menu."
        action={<ButtonLink href="/" variant="secondary">Retour à l&apos;accueil</ButtonLink>}
      />
    </main>
  );
}
