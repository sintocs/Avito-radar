import type { Metadata } from "next";

import { AnalysisFactors } from "@/components/home/analysis-factors";
import { FinalCta } from "@/components/home/final-cta";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { ReviewRisk } from "@/components/home/review-risk";
import { Safety } from "@/components/home/safety";
import { StatsBand } from "@/components/home/stats-band";
import { getCatalogMeta } from "@/server/services/catalog";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const meta = await getCatalogMeta();

  return (
    <>
      <Hero />
      <StatsBand meta={meta} />
      <HowItWorks />
      <AnalysisFactors />
      <ReviewRisk />
      <Safety />
      <FinalCta />
    </>
  );
}
