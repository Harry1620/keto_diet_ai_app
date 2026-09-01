import { ReflectionForm } from "@/components/features/reflection-form";
import { PageHeading } from "@/components/ui/page-heading";

export default function MentalPage() {
  return (
    <>
      <PageHeading
        title="Notice first. Judge less."
        description="A private check-in for patterns that numbers cannot capture."
      />
      <div className="overview-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Today’s reflection</h2>
              <p>September 2 · about two minutes</p>
            </div>
          </div>
          <ReflectionForm />
        </section>
        <aside className="overview-rail">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Recent pattern</h2>
                <p>From your own entries</p>
              </div>
            </div>
            <p className="quote">
              “Afternoon energy is more stable on days with an unrushed lunch.”
            </p>
            <p className="muted">This is an observation, not medical advice.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
