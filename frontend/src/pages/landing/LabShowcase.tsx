import { CheckCircle2 } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { Reveal } from "@/components/Reveal";
import { Alert, Skeleton } from "@/components/ui/feedback";
import type { ExcelConfig } from "@/lib/types";

// The real lab component (and its charting dependency) loads only when this section is near the viewport.
const ExcelLab = lazy(() => import("@/features/excel/ExcelLab").then((m) => ({ default: m.ExcelLab })));

const DEMO: ExcelConfig = {
  objective: "Total each region, then total the quarter.",
  scenario: "A small regional sales sheet. Numbers are fictional.",
  instructions: ["Click D2, type =SUM(B2:C2) and press Enter.", "Work down column D for the other regions.", "In B6, type =SUM(B2:B5) to total the first quarter."],
  dataset: { A1: "Region", B1: "Q1", C1: "Q2", D1: "Total", A2: "North", B2: 12, C2: 15, A3: "South", B3: 9, C3: 11, A4: "East", B4: 14, C4: 10, A5: "West", B5: 8, C5: 13, A6: "All regions" },
  checks: [], rows: 8, cols: 5, chart: false, widths: { A: 12 },
};

const POINTS = ["Practise formulas such as SUM, AVERAGE, IF and COUNTBLANK", "Work with realistic spreadsheet data, with cell references and ranges", "Receive clear feedback on every check, then try again as often as you like"];

export function LabShowcase() {
  const [asked, setAsked] = useState(false);
  return (
    <section id="lab" aria-labelledby="lab-h" className="section-y scroll-mt-20 border-t border-line bg-sage-100/60">
      <div className="container-ed">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <Reveal>
            <p className="eyebrow !text-sage-700">The differentiator</p>
            <h2 id="lab-h" className="display-lg mt-3 text-balance">Learn spreadsheets <em>by doing</em> them.</h2>
          </Reveal>
          <Reveal delay={100}>
            <p className="lede">The Excel Learning Lab is a working practice spreadsheet inside the academy. This is the real thing, not a screenshot: click a cell and try a formula.</p>
            <ul className="mt-5 space-y-2.5">{POINTS.map((p) => <li key={p} className="flex gap-2.5 text-ink-soft"><CheckCircle2 className="mt-1 size-4 shrink-0 text-sage-700" aria-hidden />{p}</li>)}</ul>
          </Reveal>
        </div>
        <Reveal delay={150} className="mt-12">
          <Suspense fallback={<Skeleton className="h-[460px] rounded-2xl" />}>
            <ExcelLab exerciseId="landing-preview" config={DEMO} results={null} passed={false} busy={false} onSubmit={() => setAsked(true)} onRetry={() => setAsked(false)} />
          </Suspense>
          {asked && <Alert kind="info" className="mt-4" title="Checking happens inside lessons">Sign in to have your work checked against each exercise’s requirements. Formulas you type here calculate straight away.</Alert>}
        </Reveal>
      </div>
    </section>
  );
}
