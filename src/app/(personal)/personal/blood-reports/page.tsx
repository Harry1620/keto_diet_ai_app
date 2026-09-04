import { BloodReportUpload } from "@/components/features/blood-report-upload";
import { PageHeading } from "@/components/ui/page-heading";
import { StatusBadge } from "@/components/ui/status-badge";

export default function BloodReportsPage() {
  return (
    <>
      <PageHeading
        title="Your reports, organized over time."
        description="Upload PDF blood reports. Extraction and clinical review connect later."
      />
      <div className="overview-grid">
        <section className="panel">
          <BloodReportUpload />
        </section>
        <aside className="overview-rail">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Recent report</h2>
                <p>July 14, 2026</p>
              </div>
              <StatusBadge tone="ready">Reviewed</StatusBadge>
            </div>
            <strong>Comprehensive metabolic panel</strong>
            <p className="muted">12 values extracted · original PDF retained</p>
          </section>
          <section className="panel privacy-note">
            <h2>Private by default</h2>
            <p>
              Reports stay in your personal space until you explicitly share them with a
              professional.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
