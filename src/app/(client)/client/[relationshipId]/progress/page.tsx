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
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Daily energy</h2>
            <p>Last seven check-ins · self-reported</p>
          </div>
        </div>
        <div className="bar-chart" aria-label="Daily energy readings" role="img">
          {values.map(({ day, value }) => (
            <div key={day}>
              <span style={{ height: `${value}%` }} />
              <small>{day}</small>
            </div>
          ))}
        </div>
      </section>
      <section className="panel-flat">
        <div className="metric-row">
          <div className="metric">
            <span>Plan consistency</span>
            <strong>76%</strong>
            <small>Up 8 points</small>
          </div>
          <div className="metric">
            <span>Reflections</span>
            <strong>6</strong>
            <small>This month</small>
          </div>
          <div className="metric">
            <span>Current streak</span>
            <strong>4d</strong>
            <small>Core actions</small>
          </div>
        </div>
      </section>
    </>
  );
}
