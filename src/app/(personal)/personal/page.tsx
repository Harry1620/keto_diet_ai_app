import { CheckCircle2, Salad } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OverviewMeal } from "@/components/personal/overview-meal";
import { OverviewReflection } from "@/components/personal/overview-reflection";
import { OverviewWalk } from "@/components/personal/overview-walk";
import { PersonalGreeting } from "@/components/personal/personal-greeting";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Metric, MetricRow } from "@/components/ui/metric";
import { TaskCheck, TaskItem, TaskList } from "@/components/ui/task-list";
import { requirePortal } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Overview" };

export default async function PersonalOverviewPage() {
  // Signed-out visitors get the tour. A real account has no meal, movement, or
  // activity history service behind it yet, so it starts empty instead of
  // reporting the tour's figures as the visitor's own. Today's reflection is
  // the exception: it lives in this browser tab, so it shows for everyone.
  const account = await requirePortal("personal");

  if (account) {
    return (
      <>
        <PersonalGreeting />
        <EmptyState
          icon={Salad}
          title="Start with a meal plan"
          body="Upload a recent blood report and Nourish builds a keto week from your markers."
          action={<Button render={<Link href="/personal/meals" />}>Create a meal plan</Button>}
        />
        <div className="mx-auto grid w-full max-w-[520px]">
          <OverviewReflection />
        </div>
      </>
    );
  }

  return (
    <>
      <PersonalGreeting />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <div className="grid min-w-0 content-start gap-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Today at a glance</CardTitle>
                <CardDescription>Small actions that support your current rhythm.</CardDescription>
              </div>
              <Badge tone="ready">Steady</Badge>
            </CardHeader>
            <MetricRow>
              <Metric label="Meals logged" value="2/3" note="Dinner remains" />
              <Metric label="Energy" value="4.1" note="7-day average" />
              <Metric label="Movement" value="38m" note="Today" />
            </MetricRow>
          </Card>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Your day</CardTitle>
                <CardDescription>A suggested rhythm, not a rigid schedule.</CardDescription>
              </div>
            </CardHeader>
            <div className="grid gap-4 xl:grid-cols-3">
              <OverviewMeal />
              <OverviewWalk />
              <OverviewReflection />
            </div>
          </Card>
        </div>

        <aside className="grid content-start gap-stack">
          <Card>
            <CardHeader>
              <CardTitle>This week</CardTitle>
            </CardHeader>
            <dl className="divide-y divide-line text-sm">
              <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
                <dt className="text-ink-soft">Meals recorded</dt>
                <dd className="font-semibold">5 days</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-ink-soft">Reflections</dt>
                <dd className="font-semibold">2 entries</dd>
              </div>
              <div className="flex items-center justify-between gap-4 pt-3">
                <dt className="text-ink-soft">Movement</dt>
                <dd className="font-semibold">164 minutes</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Next up</CardTitle>
            </CardHeader>
            <TaskList>
              <TaskItem
                marker={<CheckCircle2 size={17} className="text-leaf" />}
                title="Review meal plan"
                detail="Before grocery shopping"
                due="Today"
              />
              <TaskItem
                marker={<TaskCheck />}
                title="Refresh your meal plan"
                detail="Needs a recent blood report"
                due="Fri"
              />
            </TaskList>
          </Card>
        </aside>
      </div>
    </>
  );
}
