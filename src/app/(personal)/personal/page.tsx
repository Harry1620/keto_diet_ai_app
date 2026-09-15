import { CheckCircle2 } from "lucide-react";
import { OverviewMeal } from "@/components/personal/overview-meal";
import { OverviewReflection } from "@/components/personal/overview-reflection";
import { OverviewWalk } from "@/components/personal/overview-walk";
import { PersonalGreeting } from "@/components/personal/personal-greeting";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Metric, MetricRow } from "@/components/ui/metric";
import { Progress } from "@/components/ui/progress";
import { TaskCheck, TaskItem, TaskList } from "@/components/ui/task-list";

export default function PersonalOverviewPage() {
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
              <Metric label="Movement" value="38m" note="12 min above goal" />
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

        <aside className="grid content-start gap-[18px]">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>This week</CardTitle>
                <CardDescription>Consistency across the basics</CardDescription>
              </div>
            </CardHeader>
            <Progress value={74} aria-label="Weekly plan completion" />
            <p className="mt-[18px] text-[38px] font-[760] tracking-[-0.045em]">74%</p>
            <p className="text-[13px] text-ink-soft">Eleven of fifteen planned actions complete.</p>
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
