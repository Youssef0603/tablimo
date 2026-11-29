import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createUserClient } from "@/server/db/clients";

/** Current user + memberships, once per request. Redirects to login when signed out. */
export const requireSession = cache(async () => {
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const [{ data: memberships }, { data: admin }] = await Promise.all([
    supabase
      .from("memberships")
      .select("role, restaurant:restaurants(id, slug, name, accent_color, published, plan_id, logo_path)")
      .eq("user_id", user.id)
      .order("created_at"),
    supabase.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle(),
  ]);
  return {
    supabase,
    user,
    isPlatformAdmin: Boolean(admin),
    memberships: (memberships ?? []).filter((m) => m.restaurant !== null),
  };
});
