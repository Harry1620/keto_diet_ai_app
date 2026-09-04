import { PageHeading } from "@/components/ui/page-heading";
import { StatusBadge } from "@/components/ui/status-badge";

export default function SettingsPage() {
  return (
    <>
      <PageHeading
        title="Workspace controls."
        description="Organization details, team access, and future integration status."
      />
      <div className="settings-stack">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Workspace identity</h2>
              <p>Shown to clients and team members.</p>
            </div>
          </div>
          <form className="settings-form">
            <label>
              Workspace name
              <input className="field" defaultValue="Nourish Studio" />
            </label>
            <label>
              Public contact
              <input className="field" defaultValue="hello@nourish.example" type="email" />
            </label>
            <div>
              <button className="button button-primary" type="button">
                Save changes
              </button>
            </div>
          </form>
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Services</h2>
              <p>Code contracts exist; credentials connect later.</p>
            </div>
          </div>
          <div className="service-list">
            <div>
              <span>
                <strong>Clerk</strong>
                <small>Authentication and organizations</small>
              </span>
              <StatusBadge tone="quiet">Not connected</StatusBadge>
            </div>
            <div>
              <span>
                <strong>Convex</strong>
                <small>Data, realtime, workflows, file storage</small>
              </span>
              <StatusBadge tone="quiet">Not connected</StatusBadge>
            </div>
            <div>
              <span>
                <strong>AI providers</strong>
                <small>Parsing, scraping, transcription</small>
              </span>
              <StatusBadge tone="quiet">Not connected</StatusBadge>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
