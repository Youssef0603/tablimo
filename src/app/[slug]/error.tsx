"use client";
import { useEffect } from "react";
import { StatusPage } from "@/components/app/StatusPage";
import { reportError } from "@/lib/monitoring";

export default function MenuError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { void reportError(error, { digest: error.digest, area: "menu" }); }, [error]);
  return <StatusPage kind="menuError" tone="danger" icon="!" onRetry={reset} />;
}
