import { NotebookPen } from "lucide-react";
import { NoClients } from "@/components/features/no-clients";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { professionalScope } from "@/features/clients/caseload";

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

export default async function PlansPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const { client, demo } = await professionalScope(workspaceSlug);
  if (!client) return <NoClients demo={demo} workspaceSlug={workspaceSlug} />;

  // The page is scoped to the selected client, so the client column is gone and only
  // their plans are listed. Sample plans belong to demo mode; a signed-in workspace
  // has no plan records yet and says so rather than showing someone else's data.
  const clientPlans = demo ? plans.filter((plan) => plan.client === client.name) : [];

  return (
    <>
      <PageHeading
        title={`Plans for ${client.name}`}
        description="Every published plan is immutable, attributable, and distinct from the working draft."
        actions={<Button type="button">New plan</Button>}
      />
      {clientPlans.length ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientPlans.map((plan) => (
                <TableRow key={plan.name} className="hover:bg-paper">
                  <TableCell>
                    <strong>{plan.name}</strong>
                  </TableCell>
                  <TableCell>{plan.version}</TableCell>
                  <TableCell>{plan.updated}</TableCell>
                  <TableCell>
                    <Badge
                      tone={
                        plan.status === "Published"
                          ? "ready"
                          : plan.status === "Draft"
                            ? "quiet"
                            : "info"
                      }
                    >
                      {plan.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <EmptyState
          icon={NotebookPen}
          title={`No plans for ${client.name} yet`}
          body="Plans are drafted against approved workspace sources. Drafts stay private to you until you publish a version."
          action={<Button type="button">New plan</Button>}
        />
      )}
    </>
  );
}
