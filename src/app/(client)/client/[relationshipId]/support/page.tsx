import { ExternalLink, PhoneCall, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";

export default async function SupportPage({
  params,
}: {
  params: Promise<{ relationshipId: string }>;
}) {
  const { relationshipId } = await params;
  return (
    <>
      <PageHeading
        title="Know where to go when support cannot wait."
        description="Nourish is not an emergency service. Use local emergency care for urgent or life-threatening symptoms."
      />
      <section className="mb-5 flex max-w-[900px] items-start gap-stack rounded-xl border border-[color-mix(in_srgb,var(--danger)_35%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))] p-[22px]">
        <ShieldAlert className="shrink-0 text-danger" />
        <div>
          <h2 className="mb-1.5 text-[19px]">If you may be in immediate danger</h2>
          <p className="text-ink-soft">
            Call your local emergency number or go to the nearest emergency department now.
          </p>
        </div>
      </section>
      <div className="grid max-w-[900px] grid-cols-1 gap-stack sm:grid-cols-2">
        <Card>
          <PhoneCall className="text-rose" />
          <h2 className="mb-2 mt-5 text-xl">Contact your professional</h2>
          <p className="min-h-12 text-detail text-ink-soft">
            Put non-urgent questions about your plan in a check-in. Response times may vary.
          </p>
          <Button
            variant="secondary"
            render={<Link href={`/client/${relationshipId}/check-ins`} />}
          >
            Submit a check-in
          </Button>
        </Card>
        <Card>
          <ExternalLink className="text-rose" />
          <h2 className="mb-2 mt-5 text-xl">Local health services</h2>
          <p className="min-h-12 text-detail text-ink-soft">
            Use verified local health directories or your primary care provider for clinical
            assessment.
          </p>
        </Card>
      </div>
    </>
  );
}
