"use client";
import { useEffect } from "react";
import { Button, EmptyState } from "@/components/ui";
import { reportError } from "@/lib/monitoring";

export default function MenuError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { void reportError(error, { digest: error.digest, area: "menu" }); }, [error]);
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
