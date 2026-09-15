import { Dumbbell, Footprints, Heart, Timer } from "lucide-react";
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
          <Metric label="Progress" value="12%" note="Monthly strength gain" />
        </MetricRow>
      </Card>
      <Card flat>
        <Timeline>
          <TimelineItem
            icon={<Dumbbell />}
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
            icon={<Heart />}
            title="Cardio session"
            detail="25 min · zone 2"
            meta="Sun"
          />
          <TimelineItem
            icon={<Timer />}
            title="Mobility reset"
            detail="18 minutes · hips and shoulders"
            meta="Sat"
          />
        </Timeline>
      </Card>
      <Card className="mt-6" flat>
        <p className="text-sm font-semibold">This week's activity</p>
        <p className="mt-2 max-w-[60ch] text-sm text-ink-soft">
          Four sessions across strength, walking, cardio, and mobility, with recovery time between
          higher-effort days.
        </p>
      </Card>
    </>
  );
}
