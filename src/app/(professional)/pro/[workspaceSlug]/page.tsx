import type { CaseloadRow } from "@convex/clients";
import { CircleAlert, Clock, FileText, MessageSquareText } from "lucide-react";
import Link from "next/link";
import { NoClients } from "@/components/features/no-clients";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import { Progress } from "@/components/ui/progress";
import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { professionalScope } from "@/features/clients/caseload";
import { demoDetail } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const STALE_DAYS = 7;

const demoIcons = {
  "check-in": <CircleAlert />,
  plan: <FileText />,
  message: <MessageSquareText />,
};

function daysSince(timestamp: number) {
  return Math.round((Date.now() - timestamp) / 86_400_000);
}

function checkInLabel(timestamp: number | null) {
  if (timestamp === null) return "None yet";
  const elapsed = daysSince(timestamp);
  if (elapsed <= 0) return "Today";
  if (elapsed === 1) return "Yesterday";
  return `${elapsed} days ago`;
}

/**
 * Why this client is worth opening today, or null when they are not. Ordered by how
 * much it blocks the work: a connection that never completed outranks a late check-in.
 */
function attention(row: CaseloadRow) {
  if (row.status === "invited")
    return {
      icon: <Clock />,
      title: "Invitation is still outstanding",
      detail: "Sent · waiting on the client to enter their code",
      tone: "info" as const,
      label: "Waiting",
    };
  if (row.consentStatus === "pending")
    return {
      icon: <CircleAlert />,
      title: "Consent has not been granted",
      detail: "They accepted the invitation but have not consented yet",
      tone: "attention" as const,
      label: "Blocked",
    };
  if (row.lastCheckInAt === null)
    return {
      icon: <MessageSquareText />,
      title: "No check-in submitted yet",
      detail: "Nothing to review since they joined",
      tone: "attention" as const,
      label: "Follow up",
    };
  const elapsed = daysSince(row.lastCheckInAt);
  if (elapsed >= STALE_DAYS)
    return {
      icon: <CircleAlert />,
      title: "Weekly check-in was missed",
      detail: `Last check-in ${elapsed} days ago`,
      tone: "attention" as const,
      label: "Follow up",
    };
  return null;
}

export default async function ProfessionalOverviewPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const { client, row, demo } = await professionalScope(workspaceSlug);
  if (!client) return <NoClients demo={demo} workspaceSlug={workspaceSlug} />;

  const root = `/pro/${workspaceSlug}`;
  // Demo mode has no records, so the page reads from the sample caseload. Either way
  // every figure below belongs to the client selected in the header.
  const sample = demo ? demoDetail(client.id) : null;

  const signals = row
    ? [
        {
          label: "Program",
          value: row.program ?? "Not set",
          note: row.program ? "Current program" : "No program recorded yet",
          numeric: false,
        },
        {
          label: "Last check-in",
          value: checkInLabel(row.lastCheckInAt),
          note: row.lastCheckInAt === null ? "Nothing submitted yet" : "Most recent submission",
          numeric: false,
        },
        {
          label: "Open tasks",
          value: String(row.openTasks),
          note: row.openTasks ? "Assigned to this client" : "Nothing outstanding",
          numeric: true,
        },
      ]
    : (sample?.engagement ?? []).map((entry) => ({ ...entry, numeric: true }));
  const reason = row ? attention(row) : null;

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
                <CardTitle>{row ? "Care signals" : "Engagement"}</CardTitle>
                <CardDescription>Your work with {client.name}</CardDescription>
              </div>
            </CardHeader>
            <div className="grid">
              {signals.map((signal) => (
                <div className="border-t border-line py-3.5 first:border-t-0" key={signal.label}>
                  <span className="flex items-baseline justify-between gap-stack">
                    <strong className="text-sm">{signal.label}</strong>
                    <b className={cn("text-xl", signal.numeric && "tabular-nums")}>
                      {signal.value}
                    </b>
                  </span>
                  <small className="text-ink-soft">{signal.note}</small>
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
            {row ? (
              reason ? (
                <Timeline>
                  <TimelineItem
                    icon={reason.icon}
                    title={reason.title}
                    detail={reason.detail}
                    trailing={<Badge tone={reason.tone}>{reason.label}</Badge>}
                  />
                </Timeline>
              ) : (
                <p className="py-2 text-ink-soft">
                  {client.name} has checked in within the last {STALE_DAYS} days and nothing is
                  waiting on you.
                </p>
              )
            ) : (
              <Timeline>
                {(sample?.attention ?? []).map((item) => (
                  <TimelineItem
                    key={item.title}
                    icon={demoIcons[item.kind]}
                    title={item.title}
                    detail={item.detail}
                    // A draft waiting on you opens the draft.
                    href={"planId" in item ? `${root}/plans/${item.planId}` : undefined}
                    trailing={<Badge tone={item.tone}>{item.label}</Badge>}
                  />
                ))}
              </Timeline>
            )}
          </Card>
        </div>
        <aside className="grid content-start gap-stack">
          {row ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Relationship</CardTitle>
                  <CardDescription>Where {client.name} stands today</CardDescription>
                </div>
              </CardHeader>
              <div className="flex flex-wrap gap-2">
                <Badge tone={row.status === "active" ? "ready" : "info"}>
                  {row.status === "invited" ? "Invited" : "Active"}
                </Badge>
                {row.consentStatus ? (
                  <Badge tone={row.consentStatus === "granted" ? "ready" : "attention"}>
                    Consent {row.consentStatus}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-stack text-detail text-ink-soft">
                {row.email ?? "No email on file for this client."}
              </p>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>This week</CardTitle>
                  <CardDescription>Adherence to the current plan</CardDescription>
                </div>
              </CardHeader>
              <Progress
                value={sample?.adherence.value ?? 0}
                aria-label={`Plan adherence for ${client.name}`}
              />
              <p className="mt-stack text-[38px] font-metric tracking-[-0.045em]">
                {sample?.adherence.value ?? 0}%
              </p>
              <p className="text-detail text-ink-soft">{sample?.adherence.note}</p>
            </Card>
          )}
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
