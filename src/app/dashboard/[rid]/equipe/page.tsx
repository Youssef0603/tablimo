import { PageHeader } from "@/components/dashboard/PageHeader";
import { site } from "@/config/site";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { RequireRole } from "../reglages/require-role";
import { TeamManager } from "./team-manager";

export default async function TeamPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, role, user, restaurant } = await getRestaurantContext(rid);
  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.from("memberships").select("user_id, role, created_at").eq("restaurant_id", rid).order("created_at"),
    supabase.from("invitations").select("id, email, phone, role, token, expires_at").eq("restaurant_id", rid).is("accepted_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }),
  ]);
  const { data: profiles } = await supabase.from("profiles").select("id, full_name, email, phone").in("id", (members ?? []).map((m) => m.user_id));
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return (
    <>
      <PageHeader title="Équipe" back={`/dashboard/${rid}/reglages`} subtitle="Invitez un gérant ou un employé à modifier le menu." />
      <RequireRole role={role} min="owner">
        <TeamManager
          rid={rid}
          restaurantName={restaurant.name}
          meId={user.id}
          baseUrl={site.url}
          members={(members ?? []).map((m) => ({ ...m, profile: byId.get(m.user_id) ?? null }))}
          invites={invites ?? []}
        />
      </RequireRole>
    </>
  );
}
