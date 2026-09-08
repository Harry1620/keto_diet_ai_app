import { Activity, Brain, CheckCircle2, Salad } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Metric, MetricRow } from "@/components/ui/metric";
import { PageHeading } from "@/components/ui/page-heading";
import { Progress } from "@/components/ui/progress";
import { TaskCheck, TaskItem, TaskList } from "@/components/ui/task-list";

export default function PersonalOverviewPage() {
  return (
    <>
      <PageHeading
        title="Good morning, Aarav."
        description="Your routine, signals, and private reflections in one quiet place."
        actions={
          <Link className="button button-primary" href="/personal/mental">
            Daily reflection
          </Link>
        }
      />
      <div className="overview-grid">
        <div className="overview-main">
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
            <div className="timeline">
              <article className="timeline-item">
                <span className="timeline-mark">
                  <Salad />
                </span>
                <div>
                  <h3>Lunch · Palak paneer bowl</h3>
                  <p>Leafy greens, paneer, toasted seeds</p>
                </div>
                <time>13:00</time>
              </article>
              <article className="timeline-item">
                <span className="timeline-mark">
                  <Activity />
                </span>
                <div>
                  <h3>Light walk</h3>
                  <p>Comfortable pace after lunch</p>
                </div>
                <time>14:00</time>
              </article>
              <article className="timeline-item">
                <span className="timeline-mark">
                  <Brain />
                </span>
                <div>
                  <h3>Two-minute reflection</h3>
                  <p>Notice energy and hunger without judgment</p>
                </div>
                <time>20:30</time>
              </article>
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
