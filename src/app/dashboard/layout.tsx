import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
