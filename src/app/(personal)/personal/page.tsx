import { CheckCircle2 } from "lucide-react";
import { OverviewMeal } from "@/components/personal/overview-meal";
import { OverviewReflection } from "@/components/personal/overview-reflection";
import { OverviewWalk } from "@/components/personal/overview-walk";
import { PersonalGreeting } from "@/components/personal/personal-greeting";
import { StatusBadge } from "@/components/ui/status-badge";

export default function PersonalOverviewPage() {
  return (
    <>
      <PersonalGreeting />
      <div className="overview-grid">
        <div className="overview-main">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Today at a glance</h2>
                <p>Small actions that support your current rhythm.</p>
              </div>
              <StatusBadge tone="ready">Steady</StatusBadge>
            </div>
            <div className="metric-row">
              <div className="metric">
                <span>Meals logged</span>
                <strong>2/3</strong>
                <small>Dinner remains</small>
              </div>
              <div className="metric">
                <span>Energy</span>
                <strong>4.1</strong>
                <small>7-day average</small>
              </div>
              <div className="metric">
                <span>Movement</span>
                <strong>38m</strong>
                <small>12 min above goal</small>
              </div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Your day</h2>
                <p>A suggested rhythm, not a rigid schedule.</p>
              </div>
            </div>
            <div className="timeline">
              <OverviewMeal />
              <OverviewWalk />
              <OverviewReflection />
            </div>
          </section>
        </div>
        <aside className="overview-rail">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>This week</h2>
                <p>Consistency across the basics</p>
              </div>
            </div>
            <div className="progress-track">
              <span style={{ width: "74%" }} />
            </div>
            <p className="large-signal">74%</p>
            <p className="muted">Eleven of fifteen planned actions complete.</p>
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Next up</h2>
              </div>
            </div>
            <div className="task-list">
              <div className="task-item">
                <CheckCircle2 size={17} color="var(--leaf)" />
                <div>
                  <strong>Review meal plan</strong>
                  <small>Before grocery shopping</small>
                </div>
                <time>Today</time>
              </div>
              <div className="task-item">
                <span className="task-check" />
                <div>
                  <strong>Upload recent labs</strong>
                  <small>PDF blood report</small>
                </div>
                <time>Fri</time>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
