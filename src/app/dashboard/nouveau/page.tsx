import { PageHeader } from "@/components/dashboard/PageHeader";
import { getT } from "@/i18n/server";
import { requireSession } from "@/server/services/session";
import { OnboardingForm } from "./form";

export default async function NewRestaurantPage() {
  await requireSession();
  const t = await getT();
  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <PageHeader title={t.onboarding.title} back="/dashboard?liste=1" subtitle={t.onboarding.subtitle} />
      <OnboardingForm />
    </main>
  );
}
