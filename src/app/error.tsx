"use client";
import { useEffect } from "react";
import { Button, EmptyState } from "@/components/ui";
import { reportError } from "@/lib/monitoring";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { void reportError(error, { digest: error.digest }); }, [error]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <EmptyState tone="danger" icon="!" title="Une erreur est survenue" description="Vérifiez votre connexion internet puis réessayez. Si le problème continue, contactez-nous."
        action={<Button onClick={reset}>Réessayer</Button>} />
    </main>
  );
}
