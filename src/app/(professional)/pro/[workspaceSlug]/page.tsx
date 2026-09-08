import { CircleAlert, FileText, MessageSquareText, UserPlus } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import { Progress } from "@/components/ui/progress";
import { Timeline, TimelineItem } from "@/components/ui/timeline";

const caseload = [
  { label: "Active clients", value: "24", note: "2 joined this month" },
  { label: "Check-ins due", value: "3", note: "Oldest is 3 days" },
  { label: "Draft plans", value: "5", note: "2 ready to publish" },
];

export default async function ProfessionalOverviewPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const root = `/pro/${workspaceSlug}`;
  return (
    <>
      <PageHeading
        title="Three clients need your attention."
        description="A focused view of follow-ups, plan work, and new signals across your caseload."
        actions={<Button render={<Link href={`${root}/clients`} />}>Open clients</Button>}
      />
      <div className="grid grid-cols-1 gap-[22px] md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <div className="grid content-start gap-[18px]">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Caseload status</CardTitle>
                <CardDescription>Current workload across Nourish Studio</CardDescription>
              </div>
            </CardHeader>
            <div className="grid">
              {caseload.map((row) => (
                <div className="border-t border-line py-3.5 first:border-t-0" key={row.label}>
                  <span className="flex items-baseline justify-between gap-[18px]">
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
                <CardDescription>Ordered by urgency and recency</CardDescription>
              </div>
            </CardHeader>
            <Timeline>
              <TimelineItem
                icon={<CircleAlert />}
                title="Isha missed her weekly check-in"
                detail="Mindful routine · last activity 3 days ago"
                trailing={<Badge tone="attention">Follow up</Badge>}
              />
              <TimelineItem
                icon={<FileText />}
                title="Maya’s plan is ready for review"
                detail="Strength nutrition · draft v4"
                trailing={<Badge tone="info">Review</Badge>}
              />
              <TimelineItem
                icon={<MessageSquareText />}
                title="Aarav sent a progress note"
                detail="Metabolic reset · 16 minutes ago"
                trailing={<Badge tone="ready">New</Badge>}
              />
            </Timeline>
          </Card>
        </div>
        <aside className="grid content-start gap-[18px]">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>This week</CardTitle>
                <CardDescription>Care operations</CardDescription>
              </div>
            </CardHeader>
            <Progress value={68} aria-label="Weekly review completion" />
            <p className="mt-[18px] text-[38px] font-[760] tracking-[-0.045em]">68%</p>
            <p className="text-[13px] text-ink-soft">17 of 25 planned reviews complete.</p>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
            </CardHeader>
            <div className="grid gap-[9px]">
              <Button
                variant="secondary"
                className="justify-start"
                render={<Link href={`${root}/clients`} />}
              >
                <UserPlus size={17} /> Invite client
              </Button>
              <Button
                variant="secondary"
                className="justify-start"
                render={<Link href={`${root}/plans`} />}
              >
                <FileText size={17} /> New plan
              </Button>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
