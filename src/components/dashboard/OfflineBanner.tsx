"use client";
import { useEffect, useState } from "react";
import { IconWifiOff } from "@/components/icons";
import { useT } from "@/i18n/client";

export function OfflineBanner() {
  const t = useT();
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const u = () => setOnline(navigator.onLine);
    u();
    window.addEventListener("online", u);
    window.addEventListener("offline", u);
    return () => { window.removeEventListener("online", u); window.removeEventListener("offline", u); };
  }, []);
  if (online) return null;
  return (
    <p role="status" className="flex items-center justify-center gap-2 bg-ink px-4 py-2 text-sm text-white">
      <IconWifiOff size={16} /> {t.offline}
    </p>
  );
}
