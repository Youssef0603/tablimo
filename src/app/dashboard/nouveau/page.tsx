import { PageHeader } from "@/components/dashboard/PageHeader";
import { requireSession } from "@/server/services/session";
import { OnboardingForm } from "./form";

export default async function NewRestaurantPage() {
  await requireSession();
  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <PageHeader title="Créons votre menu" back="/dashboard?liste=1" subtitle="2 minutes. Vous pourrez tout modifier ensuite." />
      <OnboardingForm />
    </main>
  );
}
