import { useTitle } from "@/components/ui/layout";
import { Benefits } from "./landing/Benefits";
import { ClosingCta, LandingFooter } from "./landing/Closing";
import { Courses } from "./landing/Courses";
import { Hero } from "./landing/Hero";
import { HowItWorks } from "./landing/HowItWorks";
import { LabShowcase } from "./landing/LabShowcase";
import { LandingNav } from "./landing/LandingNav";

export function LandingPage() {
  useTitle("Practical workplace digital skills");
  return (
    <div className="min-h-screen">
      <a href="#main" className="skip-link">Skip to main content</a>
      <LandingNav />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Courses />
        <HowItWorks />
        <LabShowcase />
        <Benefits />
        <ClosingCta />
      </main>
      <LandingFooter />
    </div>
  );
}
