import { PageHeading } from "@/components/ui/page-heading";
import { StatusBadge } from "@/components/ui/status-badge";

export default function ClientPlanPage() {
  return (
    <>
      <PageHeading
        title="Your current care plan."
        description="Only the latest published version appears here; draft changes stay with your professional."
        actions={
          <button className="button button-secondary" type="button">
            Download PDF
          </button>
        }
      />
      <section className="plan-document">
        <header>
          <div>
            <span>Metabolic reset</span>
            <h2>Foundation phase</h2>
            <p>September 1–28, 2026</p>
          </div>
          <StatusBadge tone="ready">Published v3</StatusBadge>
        </header>
        <div className="plan-section">
          <span>01</span>
          <div>
            <h3>Meal rhythm</h3>
            <p>
              Three anchored meals. Prioritize protein and vegetables first; use the listed
              substitutions when appetite or schedule changes.
            </p>
          </div>
        </div>
        <div className="plan-section">
          <span>02</span>
          <div>
            <h3>Movement</h3>
            <p>Ten minutes of comfortable walking after one main meal, four days each week.</p>
          </div>
        </div>
        <div className="plan-section">
          <span>03</span>
          <div>
            <h3>Observation</h3>
            <p>Record afternoon energy and hunger twice this week. No calorie counting required.</p>
          </div>
        </div>
      </section>
    </>
  );
}
