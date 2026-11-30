import { AdminHeader } from "../../ui";
import { NewRestaurantForm } from "./form";

export default function AdminNewRestaurant() {
  return (
    <div className="max-w-5xl">
      <AdminHeader eyebrow="Gestion" title="Nouveau restaurant" subtitle="Après l'appel ou le rendez-vous. Vous enverrez ensuite ses accès au propriétaire sur WhatsApp." />
      <NewRestaurantForm />
    </div>
  );
}
