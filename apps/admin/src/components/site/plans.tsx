import { Check } from "lucide-react";
import { connection } from "next/server";
import { formatUsd } from "@mensualia/shared";
import { getPlans } from "@/lib/site/plans";
import { priceParts, toOffers, type PlanOffer } from "@/lib/site/pricing";
import { SectionTitle } from "./section-title";

export function PlansSection({ children }: { children: React.ReactNode }) {
  return (
    <section id="planes" className="border-y border-line bg-coal">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <SectionTitle kicker="Planes" title="Elige cómo quieres entrenar.">
          Precios finales con IVA incluido. Pagas en recepción y empiezas a entrenar el mismo día.
        </SectionTitle>
        <div className="mt-12">{children}</div>
      </div>
    </section>
  );
}

/** Los planes salen de Mensualia en cada visita: si el gimnasio cambia un precio, el sitio lo muestra. */
export async function PlanList() {
  await connection();
  const plans = await getPlans();

  if (!plans || plans.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line p-8 text-center text-mute">
        {plans
          ? "Estamos actualizando nuestros planes. Pregúntanos en recepción."
          : "No pudimos cargar los planes en este momento. Pregunta por ellos en recepción o vuelve a intentar en unos minutos."}
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))] gap-4">
      {toOffers(plans).map((offer) => (
        <PlanCard key={offer.id} offer={offer} />
      ))}
    </ul>
  );
}

function PlanCard({ offer }: { offer: PlanOffer }) {
  const { dollars, cents } = priceParts(offer.priceCents);
  return (
    <li className="group flex flex-col rounded-2xl border border-line bg-ink p-6 transition-colors hover:border-volt">
      <h3 className="font-display text-2xl font-black uppercase leading-none [font-stretch:80%]">{offer.name}</h3>
      {offer.description ? <p className="mt-3 text-sm leading-relaxed text-mute">{offer.description}</p> : null}
      <p className="mt-6 flex items-start font-display font-black [font-stretch:80%]">
        <span className="mt-2 text-2xl">$</span>
        <span className="text-6xl leading-none tracking-tight">{dollars}</span>
        <span className="mt-2 text-2xl">,{cents}</span>
      </p>
      <p className="mt-1 text-sm font-medium text-mute">{offer.period}</p>
      <ul className="mb-8 mt-6 space-y-2 border-t border-line pt-5 text-sm">
        {offer.monthlyCents ? <Perk>Equivale a {formatUsd(offer.monthlyCents)} al mes</Perk> : null}
        <Perk>IVA incluido</Perk>
      </ul>
      <a
        href="#inscripcion"
        className="mt-auto block rounded-full border border-line px-5 py-3 text-center text-sm font-semibold transition-colors group-hover:border-volt group-hover:bg-volt group-hover:text-ink"
      >
        Quiero este plan
      </a>
    </li>
  );
}

function Perk({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <Check className="mt-0.5 size-4 shrink-0 text-volt" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

export function PlanListSkeleton() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))] gap-4" aria-label="Cargando planes">
      {[0, 1, 2, 3].map((index) => (
        <li key={index} className="h-[25rem] animate-pulse rounded-2xl border border-line bg-ink" />
      ))}
    </ul>
  );
}
