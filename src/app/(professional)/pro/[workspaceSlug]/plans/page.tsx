import { PageHeading } from "@/components/ui/page-heading";
import { StatusBadge } from "@/components/ui/status-badge";

const plans = [
  {
    client: "Maya Rao",
    name: "Strength nutrition",
    version: "Draft v4",
    updated: "18 min ago",
    status: "Ready for review",
  },
  {
    client: "Aarav Mehta",
    name: "Metabolic reset",
    version: "Published v3",
    updated: "Yesterday",
    status: "Published",
  },
  {
    client: "Isha Kapoor",
    name: "Mindful routine",
    version: "Draft v2",
    updated: "Mon",
    status: "Draft",
  },
];
export default function PlansPage() {
  return (
    <>
      <PageHeading
        title="Draft deliberately. Publish clearly."
        description="Every published plan is immutable, attributable, and distinct from the working draft."
        actions={
          <button className="button button-primary" type="button">
            New plan
          </button>
        }
      />
      <section className="panel">
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Plan</th>
                <th>Version</th>
                <th>Updated</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.client}>
                  <td>
                    <strong>{plan.client}</strong>
                  </td>
                  <td>{plan.name}</td>
                  <td>{plan.version}</td>
                  <td>{plan.updated}</td>
                  <td>
                    <StatusBadge
                      tone={
                        plan.status === "Published"
                          ? "ready"
                          : plan.status === "Draft"
                            ? "quiet"
                            : "info"
                      }
                    >
                      {plan.status}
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
