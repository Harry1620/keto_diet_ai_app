import { api } from "@convex/_generated/api";
import type { CaseloadRow } from "@convex/clients";
import { fetchQuery } from "convex/nextjs";
import { CircleAlert, Clock, FileText, MessageSquareText, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import { Progress } from "@/components/ui/progress";
import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { convexToken, requirePortal } from "@/lib/identity/server";

const caseload = [
  { label: "Active clients", value: "24", note: "2 joined this month" },
  { label: "Check-ins due", value: "3", note: "Oldest is 3 days" },
  { label: "Draft plans", value: "5", note: "2 ready to publish" },
];

const STALE_DAYS = 7;

function daysSince(timestamp: number) {
  return Math.round((Date.now() - timestamp) / 86_400_000);
}

/**
 * Why a row is worth opening today, or null when it is not. Ordered by how much it
 * blocks the work: a connection that never completed outranks a late check-in.
 */
function attention(row: CaseloadRow) {
  if (row.status === "invited")
    return {
      icon: <Clock />,
      detail: "Invitation sent · waiting on the client",
      tone: "info" as const,
      label: "Waiting",
    };
  if (row.consentStatus === "pending")
    return {
      icon: <CircleAlert />,
      detail: "Accepted the invitation but has not granted consent",
      tone: "attention" as const,
      label: "Blocked",
    };
  if (row.lastCheckInAt === null)
    return {
      icon: <MessageSquareText />,
      detail: "No check-in submitted yet",
      tone: "attention" as const,
      label: "Follow up",
    };
  const elapsed = daysSince(row.lastCheckInAt);
  if (elapsed >= STALE_DAYS)
    return {
      icon: <CircleAlert />,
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
  const root = `/pro/${workspaceSlug}`;

  // Matches the layout's own demo test, so the shell and the page always agree.
  const account = await requirePortal("professional", workspaceSlug);

  if (account) {
    const { rows } = await fetchQuery(
      api.clients.caseload,
      { workspaceSlug },
      { token: await convexToken() },
    );

    if (rows.length === 0) {
      return (
        <>
          <PageHeading
            title="Your workspace is ready."
            description="Follow-ups, plan work, and new client signals collect here once your caseload starts."
          />
          <EmptyState
            icon={Users}
            title="No clients yet"
            body="Invite your first client and their program, latest check-in, and anything needing your attention will appear on this page."
            action={
              <Button render={<Link href={`${root}/clients`} />}>
                <UserPlus size={17} /> Invite a client
              </Button>
            }
          />
        </>
      );
    }

    const queue = rows.flatMap((row) => {
      const reason = attention(row);
      return reason ? [{ row, reason }] : [];
    });
    const active = rows.filter((row) => row.status === "active").length;
    const invited = rows.length - active;
    const settled = rows.length - queue.length;
    const stats = [
      {
        label: "Active clients",
        value: active,
        note: invited ? `${invited} still invited` : "All invitations accepted",
      },
      {
        label: "Needs attention",
        value: queue.length,
        note: queue.length ? "Listed in the queue below" : "Nothing outstanding",
      },
      {
        label: "Open tasks",
        value: rows.reduce((total, row) => total + row.openTasks, 0),
        note: "Across the whole caseload",
      },
    ];

    return (
      <>
        <PageHeading
          title={
            queue.length
              ? `${queue.length} ${queue.length === 1 ? "client needs" : "clients need"} your attention.`
              : "Your caseload is current."
          }
          description="A focused view of follow-ups, plan work, and new signals across your caseload."
          actions={<Button render={<Link href={`${root}/clients`} />}>Open clients</Button>}
        />
        <div className="grid grid-cols-1 gap-layout md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
          <div className="grid content-start gap-stack">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Caseload status</CardTitle>
                  <CardDescription>
                    Current workload across{" "}
                    {account.workspaces.find((w) => w?.slug === workspaceSlug)?.name ??
                      "your workspace"}
                  </CardDescription>
                </div>
              </CardHeader>
              <div className="grid">
                {stats.map((stat) => (
                  <div className="border-t border-line py-3.5 first:border-t-0" key={stat.label}>
                    <span className="flex items-baseline justify-between gap-stack">
                      <strong className="text-sm">{stat.label}</strong>
                      <b className="text-xl tabular-nums">{stat.value}</b>
                    </span>
                    <small className="text-ink-soft">{stat.note}</small>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Attention queue</CardTitle>
                  <CardDescription>
                    {queue.length
                      ? "Ordered by how much it blocks the work"
                      : "Nothing waiting on you"}
                  </CardDescription>
                </div>
              </CardHeader>
              {queue.length === 0 ? (
                <p className="py-2 text-ink-soft">
                  Every client has checked in within the last {STALE_DAYS} days and no invitations
                  are outstanding.
                </p>
              ) : (
                <Timeline>
                  {queue.map(({ row, reason }) => (
                    <TimelineItem
                      key={row.clientId}
                      icon={reason.icon}
                      title={row.name}
                      detail={reason.detail}
                      trailing={<Badge tone={reason.tone}>{reason.label}</Badge>}
                    />
                  ))}
                </Timeline>
              )}
            </Card>
          </div>
          <aside className="grid content-start gap-stack">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>This week</CardTitle>
                  <CardDescription>Clients with nothing outstanding</CardDescription>
                </div>
              </CardHeader>
              <Progress
                value={Math.round((settled / rows.length) * 100)}
                aria-label="Clients with nothing outstanding"
              />
              <p className="mt-stack text-[38px] font-metric tracking-[-0.045em]">
                {settled}/{rows.length}
              </p>
              <p className="text-detail text-ink-soft">
                The rest are listed in the attention queue.
              </p>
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

  return (
    <>
      <PageHeading
        title="Three clients need your attention."
        description="A focused view of follow-ups, plan work, and new signals across your caseload."
        actions={<Button render={<Link href={`${root}/clients`} />}>Open clients</Button>}
      />
      <div className="grid grid-cols-1 gap-layout md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <div className="grid content-start gap-stack">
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
        <aside className="grid content-start gap-stack">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>This week</CardTitle>
                <CardDescription>Care operations</CardDescription>
              </div>
            </CardHeader>
            <Progress value={68} aria-label="Weekly review completion" />
            <p className="mt-stack text-[38px] font-metric tracking-[-0.045em]">68%</p>
            <p className="text-detail text-ink-soft">17 of 25 planned reviews complete.</p>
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
