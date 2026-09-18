import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NoClients } from "@/components/features/no-clients";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { professionalScope } from "@/features/clients/caseload";
import { demoDetail } from "@/lib/demo-data";

export default async function PlanPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; planId: string }>;
}) {
  const { workspaceSlug, planId } = await params;
  const { client, demo } = await professionalScope(workspaceSlug);
  if (!client) return <NoClients demo={demo} workspaceSlug={workspaceSlug} />;

  // Plans belong to the selected client, so a plan id from another client is as
  // missing as one that never existed. A signed-in workspace has no plan records yet.
  const plan = demo ? demoDetail(client.id)?.plans.find((entry) => entry.id === planId) : undefined;
  if (!plan) notFound();

  const root = `/pro/${workspaceSlug}`;

  return (
    <>
      <PageHeading
        title={plan.name}
        description={`${plan.version} · ${plan.updated} · drafted for ${client.name}`}
        actions={
          <Button variant="secondary" render={<Link href={`${root}/plans`} />}>
            <ArrowLeft size={17} /> All plans
          </Button>
        }
      />
      {/* Plan documents stay square and carry Document Lift so they read as records, not panels. */}
      <section className="max-w-[960px] border border-line bg-surface p-[clamp(24px,5vw,58px)] shadow-document">
        <header className="flex items-start justify-between gap-layout border-b border-line-strong pb-[34px]">
          <div>
            <span className="text-caption font-extrabold uppercase tracking-[0.08em] text-rose">
              {plan.name}
            </span>
            <h2 className="mb-1 mt-2 text-[32px] tracking-[-0.035em]">{plan.phase}</h2>
            <p className="text-ink-soft">{plan.window}</p>
          </div>
          <Badge tone={plan.status === "Published" ? "ready" : "info"}>{plan.status}</Badge>
        </header>
        {plan.sections.map((section) => (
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
