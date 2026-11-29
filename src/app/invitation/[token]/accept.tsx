"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { acceptInvitation } from "@/server/actions/team";

export function AcceptButton({ token }: { token: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <Button size="lg" loading={loading} onClick={async () => {
        setLoading(true); setError(null);
        const res = await acceptInvitation(token);
        setLoading(false);
        if (!res.ok) { setError(res.error); return; }
        router.replace(`/dashboard/${res.data.restaurantId}`);
      }}>Accepter l&apos;invitation</Button>
      {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
    </div>
  );
}
