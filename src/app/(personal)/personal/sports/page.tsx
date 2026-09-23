import { Dumbbell, Footprints, Heart, PersonStanding, Timer } from "lucide-react";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Metric, MetricRow } from "@/components/ui/metric";
import { PageHeading } from "@/components/ui/page-heading";
import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { requirePortal } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Sports" };

export default async function SportsPage() {
  const account = await requirePortal("personal");

  if (account) {
    return (
      <>
        <PageHeading
          title="Movement with room to recover."
          description="Track what matters without turning every day into a competition."
        />
        <EmptyState
          icon={PersonStanding}
          title="No activity logged yet"
          body="Once you log a session, this page shows active minutes, how effort is spread across the week, and where you left room to recover."
        />
      </>
    );
  }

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
            titleAs="h2"
            icon={<Dumbbell />}
            title="Strength foundation"
            detail="6 exercises · moderate effort"
            meta="Today"
          />
          <TimelineItem
            titleAs="h2"
            icon={<Footprints />}
            title="Evening walk"
            detail="3.8 km · easy pace"
            meta="Mon"
          />
          <TimelineItem
            titleAs="h2"
            icon={<Heart />}
            title="Cardio session"
            detail="25 min · zone 2"
            meta="Sun"
          />
          <TimelineItem
            titleAs="h2"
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
