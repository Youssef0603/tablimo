import { AdminHeader, Panel } from "../../ui";
import { NewRestaurantForm } from "./form";

export default function AdminNewRestaurant() {
  return (
    <>
      <AdminHeader eyebrow="Gestion" title="Nouveau restaurant" subtitle="Après l'appel ou le rendez-vous. Vous enverrez ensuite ses accès au propriétaire sur WhatsApp." />
      <Panel className="max-w-xl"><NewRestaurantForm /></Panel>
    </>
  );
}
