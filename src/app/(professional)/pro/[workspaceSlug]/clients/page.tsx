import { PageHeading } from "@/components/ui/page-heading";
import { StatusBadge } from "@/components/ui/status-badge";
import { demoClients } from "@/lib/demo-data";

export default function ClientsPage() {
  return (
    <>
      <PageHeading
        title="Your caseload, clearly sorted."
        description="Find the relationship, recent signal, and next action without opening five screens."
        actions={
          <button className="button button-primary" type="button">
            Invite client
          </button>
        }
      />
      <section className="panel">
        <div className="table-toolbar">
          <label>
            <span className="sr-only">Filter clients</span>
            <input className="field" placeholder="Filter clients…" />
          </label>
          <select className="select" aria-label="Client status">
            <option>All statuses</option>
            <option>Needs check-in</option>
            <option>On track</option>
          </select>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Program</th>
                <th>Last check-in</th>
                <th>Readiness</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {demoClients.map((client) => (
                <tr key={client.id}>
                  <td>
                    <div className="person-cell">
                      <span className="person-avatar">{client.initials}</span>
                      <div>
                        <strong>{client.name}</strong>
                        <small>{client.id}</small>
                      </div>
                    </div>
                  </td>
                  <td>{client.program}</td>
                  <td>{client.lastCheckIn}</td>
                  <td>{client.readiness}%</td>
                  <td>
                    <StatusBadge tone={client.status === "On track" ? "ready" : "attention"}>
                      {client.status}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
