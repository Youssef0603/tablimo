"use client";
import { Button, EmptyState } from "@/components/ui";

export default function MenuError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <EmptyState
        tone="danger"
        icon="!"
        title="Le menu n'a pas pu se charger"
        description="Vérifiez votre connexion internet puis réessayez."
        action={<Button onClick={reset}>Réessayer</Button>}
      />
    </main>
  );
}
