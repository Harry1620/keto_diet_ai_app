import { ExternalLink, PhoneCall, ShieldAlert } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";

export default function SupportPage() {
  return (
    <>
      <PageHeading
        title="Know where to go when support cannot wait."
        description="Nourish is not an emergency service. Use local emergency care for urgent or life-threatening symptoms."
      />
      <section className="support-alert">
        <ShieldAlert />
        <div>
          <h2>If you may be in immediate danger</h2>
          <p>Call your local emergency number or go to the nearest emergency department now.</p>
        </div>
      </section>
      <div className="support-options">
        <article className="panel">
          <PhoneCall />
          <h2>Contact your professional</h2>
          <p>
            Use secure messages for non-urgent questions about your plan. Response times may vary.
          </p>
          <a className="button button-secondary" href="../messages">
            Open messages
          </a>
        </article>
        <article className="panel">
          <ExternalLink />
          <h2>Local health services</h2>
          <p>
            Use verified local health directories or your primary care provider for clinical
            assessment.
          </p>
          <button className="button button-secondary" type="button">
            View guidance
          </button>
        </article>
      </div>
    </>
  );
}
