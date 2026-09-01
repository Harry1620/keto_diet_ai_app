import { CheckCircle2, Circle, MessageSquareText, Salad } from "lucide-react";
import Link from "next/link";
import { PageHeading } from "@/components/ui/page-heading";
import { StatusBadge } from "@/components/ui/status-badge";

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
          <Link className="button button-secondary" href={`/client/${relationshipId}/messages`}>
            <MessageSquareText size={17} /> Ask a question
          </Link>
        }
      />
      <div className="overview-grid">
        <div className="overview-main">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Today’s plan</h2>
                <p>Wednesday, September 2</p>
              </div>
              <StatusBadge tone="ready">Plan v3</StatusBadge>
            </div>
            <div className="task-list">
              <div className="task-item">
                <CheckCircle2 size={18} color="var(--leaf)" />
                <div>
                  <strong>Protein-forward breakfast</strong>
                  <small>Paneer bhurji with greens</small>
                </div>
                <time>Done</time>
              </div>
              <div className="task-item">
                <Circle size={18} />
                <div>
                  <strong>Ten-minute walk after lunch</strong>
                  <small>Easy pace is enough</small>
                </div>
                <time>14:00</time>
              </div>
              <div className="task-item">
                <Circle size={18} />
                <div>
                  <strong>Evening reflection</strong>
                  <small>Energy, hunger, and one note</small>
                </div>
                <time>20:30</time>
              </div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Lunch focus</h2>
                <p>Flexible within the same intent</p>
              </div>
            </div>
            <div className="focus-meal">
              <Salad />
              <div>
                <strong>Palak paneer bowl</strong>
                <p>Leafy greens, paneer, toasted seeds. Swap paneer for tofu if preferred.</p>
              </div>
            </div>
          </section>
        </div>
        <aside className="overview-rail">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Weekly rhythm</h2>
                <p>Four days into this cycle</p>
              </div>
            </div>
            <div className="progress-track">
              <span style={{ width: "71%" }} />
            </div>
            <p className="large-signal">5/7</p>
            <p className="muted">Core actions completed this week.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
