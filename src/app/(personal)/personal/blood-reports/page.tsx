import { BloodReportUpload } from "@/components/features/blood-report-upload";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";

export default function BloodReportsPage() {
  return (
    <>
      <PageHeading
        title="Your reports, organized over time."
        description="Upload PDF blood reports. Extraction and clinical review connect later."
      />
      <div className="grid grid-cols-1 gap-[22px] md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <Card>
          <BloodReportUpload />
        </Card>
        <aside className="grid content-start gap-[18px]">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recent report</CardTitle>
                <CardDescription>July 14, 2026</CardDescription>
              </div>
              <Badge tone="ready">Reviewed</Badge>
            </CardHeader>
            <strong>Comprehensive metabolic panel</strong>
            <p className="text-[13px] text-ink-soft">12 values extracted · original PDF retained</p>
          </Card>
          <Card className="bg-leaf-soft">
            <h2 className="text-lg">Private by default</h2>
            <p className="mt-2 text-[13px] text-ink-soft">
              Reports stay in your personal space until you explicitly share them with a
              professional.
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}
