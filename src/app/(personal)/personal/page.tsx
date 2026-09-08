import { Activity, Brain, CheckCircle2, Salad } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Metric, MetricRow } from "@/components/ui/metric";
import { PageHeading } from "@/components/ui/page-heading";
import { Progress } from "@/components/ui/progress";
import { TaskCheck, TaskItem, TaskList } from "@/components/ui/task-list";
import { Timeline, TimelineItem } from "@/components/ui/timeline";

export default function PersonalOverviewPage() {
  return (
    <>
      <PageHeading
        title="Good morning, Aarav."
        description="Your routine, signals, and private reflections in one quiet place."
        actions={<Button render={<Link href="/personal/mental" />}>Daily reflection</Button>}
      />
      <div className="grid grid-cols-1 gap-[22px] md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <div className="grid content-start gap-[18px]">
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
            <Timeline>
              <TimelineItem
                icon={<Salad />}
                title="Lunch · Palak paneer bowl"
                detail="Leafy greens, paneer, toasted seeds"
                meta="13:00"
              />
              <TimelineItem
                icon={<Activity />}
                title="Light walk"
                detail="Comfortable pace after lunch"
                meta="14:00"
              />
              <TimelineItem
                icon={<Brain />}
                title="Two-minute reflection"
                detail="Notice energy and hunger without judgment"
                meta="20:30"
              />
            </Timeline>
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
                title="Upload recent labs"
                detail="PDF blood report"
                due="Fri"
              />
            </TaskList>
          </Card>
        </aside>
      </div>
    </>
  );
}
