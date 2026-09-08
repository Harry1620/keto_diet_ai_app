import { Activity, Footprints, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Metric, MetricRow } from "@/components/ui/metric";
import { PageHeading } from "@/components/ui/page-heading";
import { Timeline, TimelineItem } from "@/components/ui/timeline";

export default function SportsPage() {
  return (
    <>
      <PageHeading
        title="Movement with room to recover."
        description="Track what matters without turning every day into a competition."
        actions={<Button type="button">Log activity</Button>}
      />
      <Card>
        <MetricRow>
          <Metric label="Active minutes" value="164" note="This week" />
          <Metric label="Sessions" value="4" note="Strength and walking" />
          <Metric label="Recovery" value="Good" note="Self-reported" />
        </MetricRow>
      </Card>
      <Card flat>
        <Timeline>
          <TimelineItem
            icon={<Activity />}
            title="Strength foundation"
            detail="6 exercises · moderate effort"
            meta="Today"
          />
          <TimelineItem
            icon={<Footprints />}
            title="Evening walk"
            detail="3.8 km · easy pace"
            meta="Mon"
          />
          <TimelineItem
            icon={<Timer />}
            title="Mobility reset"
            detail="18 minutes · hips and shoulders"
            meta="Sun"
          />
        </Timeline>
      </Card>
    </>
  );
}
