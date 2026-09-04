import { Activity, Footprints, Timer } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";

export default function SportsPage() {
  return (
    <>
      <PageHeading
        title="Movement with room to recover."
        description="Track what matters without turning every day into a competition."
        actions={
          <button className="button button-primary" type="button">
            Log activity
          </button>
        }
      />
      <section className="panel">
        <div className="metric-row">
          <div className="metric">
            <span>Active minutes</span>
            <strong>164</strong>
            <small>This week</small>
          </div>
          <div className="metric">
            <span>Sessions</span>
            <strong>4</strong>
            <small>Strength and walking</small>
          </div>
          <div className="metric">
            <span>Recovery</span>
            <strong>Good</strong>
            <small>Self-reported</small>
          </div>
        </div>
      </section>
      <section className="panel-flat">
        <div className="timeline">
          <article className="timeline-item">
            <span className="timeline-mark">
              <Activity />
            </span>
            <div>
              <h3>Strength foundation</h3>
              <p>6 exercises · moderate effort</p>
            </div>
            <time>Today</time>
          </article>
          <article className="timeline-item">
            <span className="timeline-mark">
              <Footprints />
            </span>
            <div>
              <h3>Evening walk</h3>
              <p>3.8 km · easy pace</p>
            </div>
            <time>Mon</time>
          </article>
          <article className="timeline-item">
            <span className="timeline-mark">
              <Timer />
            </span>
            <div>
              <h3>Mobility reset</h3>
              <p>18 minutes · hips and shoulders</p>
            </div>
            <time>Sun</time>
          </article>
        </div>
      </section>
    </>
  );
}
