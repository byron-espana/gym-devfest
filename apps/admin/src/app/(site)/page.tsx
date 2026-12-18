import { Suspense } from "react";
import { Faq } from "@/components/site/faq";
import { Features } from "@/components/site/features";
import { Hero } from "@/components/site/hero";
import { Join } from "@/components/site/join";
import { Location } from "@/components/site/location";
import { Marquee } from "@/components/site/marquee";
import { PlanList, PlanListSkeleton, PlansSection } from "@/components/site/plans";
import { Schedule } from "@/components/site/schedule";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Marquee />
        <Features />
        <PlansSection>
          <Suspense fallback={<PlanListSkeleton />}>
            <PlanList />
          </Suspense>
        </PlansSection>
        <Schedule />
        <Join />
        <Location />
        <Faq />
      </main>
      <SiteFooter />
    </>
  );
}
