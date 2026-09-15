import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Metric, MetricRow } from "@/components/ui/metric";
import { PageHeading } from "@/components/ui/page-heading";

const values = [
  { day: "Thu", value: 48 },
  { day: "Fri", value: 62 },
  { day: "Sat", value: 55 },
  { day: "Sun", value: 74 },
  { day: "Mon", value: 69 },
  { day: "Tue", value: 81 },
  { day: "Wed", value: 78 },
];

export default function ProgressPage() {
  return (
    <>
      <PageHeading
        title="Patterns over perfection."
        description="A calm view of consistency, energy, and the signals you choose to track."
      />
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Daily energy</CardTitle>
            <CardDescription>Last seven check-ins · self-reported</CardDescription>
          </div>
        </CardHeader>
        <div
          className="grid h-[300px] grid-cols-7 items-end gap-[clamp(8px,2vw,24px)] pt-[30px]"
          aria-label="Daily energy readings"
          role="img"
        >
          {values.map(({ day, value }) => (
            <div
              className="grid h-full grid-rows-[1fr_auto] items-end gap-2.5 text-center"
              key={day}
            >
              <span
                className="block min-h-1 self-end rounded-t-lg rounded-b-[2px] bg-rose opacity-[0.82]"
                style={{ height: `${value}%` }}
              />
              <small className="text-[10px] text-ink-soft">{day}</small>
            </div>
          ))}
        </div>
      </Card>
      <Card flat>
        <MetricRow>
          <Metric label="Plan notes" value="5" note="Last seven days" />
          <Metric label="Reflections" value="6" note="This month" />
          <Metric label="Latest check-in" value="Wed" note="Energy and routine" />
        </MetricRow>
      </Card>
    </>
  );
}
