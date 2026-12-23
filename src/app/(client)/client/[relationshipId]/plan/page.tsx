import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import { requirePortal } from "@/lib/identity/server";

export const metadata: Metadata = { title: "My plan" };

const sections = [
  {
    index: "01",
    title: "Meal rhythm",
    body: "Three anchored meals. Prioritize protein and vegetables first; use the listed substitutions when appetite or schedule changes.",
  },
  {
    index: "02",
    title: "Movement",
    body: "Ten minutes of comfortable walking after one main meal, four days each week.",
  },
  {
    index: "03",
    title: "Observation",
    body: "Record afternoon energy and hunger twice this week. No calorie counting required.",
  },
];

export default async function ClientPlanPage({
  params,
}: {
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;
  const account = await requirePortal("client", relationshipId);

  if (account) {
    return (
      <>
        <PageHeading
          title="Your current care plan."
          description="Only the latest published version appears here; draft changes stay with your professional."
        />
        <EmptyState
          icon={FileText}
          title="No published plan yet"
          body="Once your professional publishes a version, the full plan appears here and stays available to read or download."
        />
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="Your current care plan."
        description="Only the latest published version appears here; draft changes stay with your professional."
        actions={
          <Button variant="secondary" type="button">
            Download PDF
          </Button>
        }
      />
      {/* Plan documents stay square and carry Document Lift so they read as records, not panels. */}
      <section className="max-w-[960px] border border-line bg-surface p-[clamp(24px,5vw,58px)] shadow-document">
        <header className="flex items-start justify-between gap-layout border-b border-line-strong pb-[34px]">
          <div>
            <span className="text-caption font-extrabold uppercase tracking-[0.08em] text-rose">
              Metabolic reset
            </span>
            <h2 className="mb-1 mt-2 text-[32px] tracking-[-0.035em]">Foundation phase</h2>
            <p className="text-ink-soft">September 1–28, 2026</p>
          </div>
          <Badge tone="ready">Published v3</Badge>
        </header>
        {sections.map((section) => (
          <div
            className="grid grid-cols-[48px_1fr] gap-5 border-b border-line py-7"
            key={section.index}
          >
            <span className="text-detail font-extrabold text-rose">{section.index}</span>
            <div>
              <h3 className="mb-[7px] text-lg">{section.title}</h3>
              <p className="max-w-[65ch] text-ink-soft">{section.body}</p>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
