"use client";
import { useEffect } from "react";
import { reportError } from "@/lib/monitoring";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { void reportError(error, { digest: error.digest, boundary: "global" }); }, [error]);
  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, background: "#f7f6f4", color: "#1c1a17" }}>
        <main style={{ textAlign: "center", padding: 24, maxWidth: 360 }}>
          <h1 style={{ fontSize: 22 }}>Oups, une erreur est survenue</h1>
          <p style={{ color: "#5f5a52" }}>Vérifiez votre connexion puis réessayez.</p>
          <button onClick={reset} style={{ minHeight: 48, padding: "0 20px", borderRadius: 12, border: 0, background: "#c24a27", color: "#fff", fontWeight: 700, fontSize: 16 }}>Réessayer</button>
        </main>
      </body>
    </html>
  );
}
