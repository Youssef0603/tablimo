import { PageHeader } from "@/components/dashboard/PageHeader";
import { formatCIPhone } from "@/lib/format";
import { isPhoneAuthEmail } from "@/lib/auth-identity";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { AccountForm } from "./form";

export default async function AccountPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, user } = await getRestaurantContext(rid);
  const { data: profile } = await supabase.from("profiles").select("full_name, phone, email").eq("id", user.id).maybeSingle();
  const login = isPhoneAuthEmail(user.email) ? formatCIPhone(profile?.phone ?? "") : user.email ?? "";
  return (
    <>
      <PageHeader title="Mon compte" back={`/dashboard/${rid}/reglages`} subtitle={`Connexion : ${login}`} />
      <AccountForm name={profile?.full_name ?? ""} />
    </>
  );
}
