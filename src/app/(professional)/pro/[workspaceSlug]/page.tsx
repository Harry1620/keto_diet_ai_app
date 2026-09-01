import { CircleAlert, FileText, MessageSquareText, UserPlus } from "lucide-react";
import Link from "next/link";
import { PageHeading } from "@/components/ui/page-heading";
import { StatusBadge } from "@/components/ui/status-badge";

export default async function ProfessionalOverviewPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const root = `/pro/${workspaceSlug}`;
  return (
    <>
      <PageHeading
        title="Three clients need your attention."
        description="A focused view of follow-ups, plan work, and new signals across your caseload."
        actions={
          <Link className="button button-primary" href={`${root}/clients`}>
            Open clients
          </Link>
        }
      />
      <div className="overview-grid">
        <div className="overview-main">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Caseload status</h2>
                <p>Current workload across Nourish Studio</p>
              </div>
            </div>
            <div className="caseload-status">
              <div>
                <span>
                  <strong>Active clients</strong>
                  <b>24</b>
                </span>
                <small>2 joined this month</small>
              </div>
              <div>
                <span>
                  <strong>Check-ins due</strong>
                  <b>3</b>
                </span>
                <small>Oldest is 3 days</small>
              </div>
              <div>
                <span>
                  <strong>Draft plans</strong>
                  <b>5</b>
                </span>
                <small>2 ready to publish</small>
              </div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Attention queue</h2>
                <p>Ordered by urgency and recency</p>
              </div>
            </div>
            <div className="timeline">
              <article className="timeline-item">
                <span className="timeline-mark">
                  <CircleAlert />
                </span>
                <div>
                  <h3>Isha missed her weekly check-in</h3>
                  <p>Mindful routine · last activity 3 days ago</p>
                </div>
                <StatusBadge tone="attention">Follow up</StatusBadge>
              </article>
              <article className="timeline-item">
                <span className="timeline-mark">
                  <FileText />
                </span>
                <div>
                  <h3>Maya’s plan is ready for review</h3>
                  <p>Strength nutrition · draft v4</p>
                </div>
                <StatusBadge tone="info">Review</StatusBadge>
              </article>
              <article className="timeline-item">
                <span className="timeline-mark">
                  <MessageSquareText />
                </span>
                <div>
                  <h3>Aarav sent a progress note</h3>
                  <p>Metabolic reset · 16 minutes ago</p>
                </div>
                <StatusBadge tone="ready">New</StatusBadge>
              </article>
            </div>
          </section>
        </div>
        <aside className="overview-rail">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>This week</h2>
                <p>Care operations</p>
              </div>
            </div>
            <div className="progress-track">
              <span style={{ width: "68%" }} />
            </div>
            <p className="large-signal">68%</p>
            <p className="muted">17 of 25 planned reviews complete.</p>
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Quick actions</h2>
              </div>
            </div>
            <div className="action-stack">
              <Link className="button button-secondary" href={`${root}/clients`}>
                <UserPlus size={17} /> Invite client
              </Link>
              <Link className="button button-secondary" href={`${root}/plans`}>
                <FileText size={17} /> New plan
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
