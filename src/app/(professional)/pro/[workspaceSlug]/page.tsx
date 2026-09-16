import { CircleAlert, FileText, MessageSquareText } from "lucide-react";
import Link from "next/link";
import { NoClients } from "@/components/features/no-clients";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import { Progress } from "@/components/ui/progress";
import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { professionalScope } from "@/features/clients/caseload";

const engagement = [
  { label: "Weeks together", value: "6", note: "Started 12 February" },
  { label: "Check-ins logged", value: "14", note: "Last one 3 days ago" },
  { label: "Plan versions", value: "4", note: "1 draft awaiting review" },
];

export default async function ProfessionalOverviewPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const { client, demo } = await professionalScope(workspaceSlug);
  if (!client) return <NoClients demo={demo} workspaceSlug={workspaceSlug} />;

  const root = `/pro/${workspaceSlug}`;
  return (
    <>
      <PageHeading
        title={client.name}
        description="Follow-ups, plan work, and new signals for the client you have in view."
      />
      <div className="grid grid-cols-1 gap-layout md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <div className="grid content-start gap-stack">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Engagement</CardTitle>
                <CardDescription>Your work with {client.name}</CardDescription>
              </div>
            </CardHeader>
            <div className="grid">
              {engagement.map((row) => (
                <div className="border-t border-line py-3.5 first:border-t-0" key={row.label}>
                  <span className="flex items-baseline justify-between gap-stack">
                    <strong className="text-sm">{row.label}</strong>
                    <b className="text-xl tabular-nums">{row.value}</b>
                  </span>
                  <small className="text-ink-soft">{row.note}</small>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Attention queue</CardTitle>
                <CardDescription>What {client.name} needs from you next</CardDescription>
              </div>
            </CardHeader>
            <Timeline>
              <TimelineItem
                icon={<CircleAlert />}
                title="Weekly check-in was missed"
                detail="Last activity 3 days ago"
                trailing={<Badge tone="attention">Follow up</Badge>}
              />
              <TimelineItem
                icon={<FileText />}
                title="Draft v4 is ready for review"
                detail="Edited 18 minutes ago"
                trailing={<Badge tone="info">Review</Badge>}
              />
              <TimelineItem
                icon={<MessageSquareText />}
                title="Progress note received"
                detail="16 minutes ago"
                trailing={<Badge tone="ready">New</Badge>}
              />
            </Timeline>
          </Card>
        </div>
        <aside className="grid content-start gap-stack">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>This week</CardTitle>
                <CardDescription>Adherence to the current plan</CardDescription>
              </div>
            </CardHeader>
            <Progress value={68} aria-label={`Plan adherence for ${client.name}`} />
            <p className="mt-stack text-[38px] font-metric tracking-[-0.045em]">68%</p>
            <p className="text-detail text-ink-soft">17 of 25 planned actions complete.</p>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
            </CardHeader>
            {/* Inviting a client lives in the header switcher, next to the list it
                adds to, so it is not duplicated here. */}
            <div className="grid gap-[9px]">
              <Button
                variant="secondary"
                className="justify-start"
                render={<Link href={`${root}/plans`} />}
              >
                <FileText size={17} /> Open plans
              </Button>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
