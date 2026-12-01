"use client";
import { useEffect } from "react";
import { StatusPage } from "@/components/app/StatusPage";
import { reportError } from "@/lib/monitoring";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { void reportError(error, { digest: error.digest }); }, [error]);
  return <StatusPage kind="error" tone="danger" icon="!" onRetry={reset} />;
}
