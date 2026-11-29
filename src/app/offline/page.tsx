import type { Metadata } from "next";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "Hors ligne", robots: { index: false } };
export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <EmptyState icon="📶" title="Vous êtes hors ligne" description="Vérifiez votre connexion internet. Les menus déjà consultés restent disponibles." />
    </main>
  );
}
