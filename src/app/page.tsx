import { ButtonLink } from "@/components/ui";
import { site } from "@/config/site";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-16">
      <p className="text-sm font-bold uppercase tracking-wider text-brand-ink">{site.name}</p>
      <h1 className="text-3xl font-extrabold tracking-tight">Votre menu sur le téléphone de vos clients, en un scan.</h1>
      <p className="text-lg text-ink-muted">
        Pas d&apos;application, pas d&apos;inscription. Modifiez vos prix et vos plats en quelques secondes depuis votre téléphone.
      </p>
      <div className="flex flex-col gap-3">
        <ButtonLink href="/chez-tantie-awa" size="lg" block>Voir un menu exemple</ButtonLink>
        <ButtonLink href="/design" variant="secondary" size="lg" block>Design system</ButtonLink>
      </div>
    </main>
  );
}
