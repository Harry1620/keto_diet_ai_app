import { CheckCircle2, Circle, MessageSquareText, Salad } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import { Progress } from "@/components/ui/progress";
import { TaskItem, TaskList } from "@/components/ui/task-list";

export default async function ClientTodayPage({
  params,
}: {
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;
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
      <div className="grid grid-cols-1 gap-[22px] md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <div className="grid content-start gap-[18px]">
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
                <p className="mt-[5px] text-[13px] text-ink-soft">
                  Leafy greens, paneer, toasted seeds. Swap paneer for tofu if preferred.
                </p>
              </div>
            </div>
          </Card>
        </div>
        <aside className="grid content-start gap-[18px]">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Weekly rhythm</CardTitle>
                <CardDescription>Four days into this cycle</CardDescription>
              </div>
            </CardHeader>
            <Progress value={71} aria-label="Weekly core actions completed" />
            <p className="mt-[18px] text-[38px] font-[760] tracking-[-0.045em]">5/7</p>
            <p className="text-[13px] text-ink-soft">Core actions completed this week.</p>
          </Card>
        </aside>
      </div>
    </>
  );
}
