import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { formatCIPhone } from "@/lib/format";
import { isPhoneAuthEmail } from "@/lib/auth-identity";
import { getRestaurantContext } from "@/server/services/restaurant-context";
import { AccountForm } from "./form";

export default async function AccountPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid: ref } = await params;
  const { restaurant: { id: rid }, dash } = await getRestaurantContext(ref);
  const [{ supabase, user }, t] = await Promise.all([getRestaurantContext(rid), getT()]);
  const { data: profile } = await supabase.from("profiles").select("full_name, phone, email").eq("id", user.id).maybeSingle();
  const login = isPhoneAuthEmail(user.email) ? formatCIPhone(profile?.phone ?? "") : user.email ?? "";
  return (
    <>
      <PageHeader title={t.settings.account.title} back={`${dash}/reglages`} subtitle={<>{t.settings.account.login} <bdi dir="ltr">{login}</bdi></>} />
      <AccountForm name={profile?.full_name ?? ""} />
    </>
  );
}
