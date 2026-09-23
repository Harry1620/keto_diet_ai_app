import { CheckCircle2, Circle, ClipboardCheck, MessageSquareText, Salad } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import { Progress } from "@/components/ui/progress";
import { TaskItem, TaskList } from "@/components/ui/task-list";
import { requirePortal } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Today" };

export default async function ClientTodayPage({
  params,
}: {
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;

  // Matches the layout's own demo test, so the shell and the page always agree. A
  // real relationship has no published plan behind it yet, so the day stays empty
  // rather than showing the tour's tasks.
  const account = await requirePortal("client", relationshipId);

  if (account) {
    return (
      <>
        <PageHeading
          title="Your day, once your plan arrives."
          description="When your professional publishes a plan, its daily actions appear here."
          actions={
            <Button
              variant="secondary"
              render={<Link href={`/client/${relationshipId}/messages`} />}
            >
              <MessageSquareText size={17} /> Ask a question
            </Button>
          }
        />
        <EmptyState
          icon={ClipboardCheck}
          title="No plan published yet"
          body="Your professional is preparing your plan. Drafts stay with them until a version is published, and you will see today's actions here as soon as it is."
          action={
            <Button render={<Link href={`/client/${relationshipId}/check-ins`} />}>
              Submit a check-in
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="One day. Three useful actions."
        description="Your current plan from Dr. Ananya, translated into a manageable day."
        actions={
          <Button variant="secondary" render={<Link href={`/client/${relationshipId}/messages`} />}>
            <MessageSquareText size={17} /> Ask a question
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-layout md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <div className="grid content-start gap-stack">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Today’s plan</CardTitle>
                <CardDescription>Wednesday, September 2</CardDescription>
              </div>
              <Badge tone="ready">Plan v3</Badge>
            </CardHeader>
            <TaskList>
              <TaskItem
                marker={<CheckCircle2 size={18} className="text-leaf" />}
                title="Protein-forward breakfast"
                detail="Paneer bhurji with greens"
                due="Done"
              />
              <TaskItem
                marker={<Circle size={18} />}
                title="Ten-minute walk after lunch"
                detail="Easy pace is enough"
                due="14:00"
              />
              <TaskItem
                marker={<Circle size={18} />}
                title="Evening reflection"
                detail="Energy, hunger, and one note"
                due="20:30"
              />
            </TaskList>
          </Card>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Lunch focus</CardTitle>
                <CardDescription>Flexible within the same intent</CardDescription>
              </div>
            </CardHeader>
            <div className="flex items-start gap-4">
              <Salad className="w-7 shrink-0 text-rose" />
              <div>
                <strong className="text-lg">Palak paneer bowl</strong>
                <p className="mt-[5px] text-detail text-ink-soft">
                  Leafy greens, paneer, toasted seeds. Swap paneer for tofu if preferred.
                </p>
              </div>
            </div>
          </Card>
        </div>
        <aside className="grid content-start gap-stack">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Weekly rhythm</CardTitle>
                <CardDescription>Four days into this cycle</CardDescription>
              </div>
            </CardHeader>
            <Progress value={71} aria-label="Weekly core actions completed" />
            <p className="mt-stack text-[38px] font-metric tracking-[-0.045em]">5/7</p>
            <p className="text-detail text-ink-soft">Core actions completed this week.</p>
          </Card>
        </aside>
      </div>
    </>
  );
}
