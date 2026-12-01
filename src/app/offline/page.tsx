import type { Metadata } from "next";
import { StatusPage } from "@/components/app/StatusPage";

export const metadata: Metadata = { title: "Hors ligne · Offline · غير متصل", robots: { index: false } };
export const dynamic = "force-static";

export default function OfflinePage() {
  return <StatusPage kind="offline" icon="📶" />;
}
