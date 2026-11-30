import { PageHeader } from "@/components/dashboard/PageHeader";
import { NewRestaurantForm } from "./form";

export default function AdminNewRestaurant() {
  return (
    <>
      <PageHeader title="Créer un restaurant" back="/admin" subtitle="Pour une installation sur place. Le propriétaire se connecte ensuite avec son e-mail ou son téléphone." />
      <NewRestaurantForm />
    </>
  );
}
