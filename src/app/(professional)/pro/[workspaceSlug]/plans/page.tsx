import { NotebookPen } from "lucide-react";
import Link from "next/link";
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
import { demoDetail } from "@/lib/demo-data";

export default async function PlansPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const { client, demo } = await professionalScope(workspaceSlug);
  if (!client) return <NoClients demo={demo} workspaceSlug={workspaceSlug} />;

  const root = `/pro/${workspaceSlug}`;
  // The page is scoped to the selected client, so the client column is gone and only
  // their plans are listed. Sample plans belong to demo mode; a signed-in workspace
  // has no plan records yet and says so rather than showing someone else's data.
  const plans = demo ? (demoDetail(client.id)?.plans ?? []) : [];

  return (
    <>
      <PageHeading
        title={`Plans for ${client.name}`}
        description="Every published plan is immutable, attributable, and distinct from the working draft."
        actions={<Button type="button">New plan</Button>}
      />
      {plans.length ? (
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
              {plans.map((plan) => (
                <TableRow key={plan.id} className="hover:bg-paper">
                  <TableCell>
                    <Link className="font-bold hover:underline" href={`${root}/plans/${plan.id}`}>
                      {plan.name}
                    </Link>
                  </TableCell>
                  <TableCell>{plan.version}</TableCell>
                  <TableCell>{plan.updated}</TableCell>
                  <TableCell>
                    {/* The status is the reason to open the plan, so it opens it. */}
                    <Badge
                      render={<Link href={`${root}/plans/${plan.id}`} />}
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
