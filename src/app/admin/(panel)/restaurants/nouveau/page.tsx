import { getT } from "@/i18n/server";
import { AdminHeader } from "../../ui";
import { NewRestaurantForm } from "./form";

export default async function AdminNewRestaurant() {
  const t = (await getT()).admin;
  return (
    <div className="max-w-5xl">
      <AdminHeader eyebrow={t.nav.manage} title={t.nav.newRestaurant} subtitle={t.create.subtitle} />
      <NewRestaurantForm />
    </div>
  );
}
