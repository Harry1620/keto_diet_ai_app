import { NotebookPen } from "lucide-react";
import type { Metadata } from "next";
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
import { requirePortal } from "@/lib/identity/server";

export const metadata: Metadata = { title: "Plans" };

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
  const account = await requirePortal("professional", workspaceSlug);

  if (account) {
    return (
      <>
        <PageHeading
          title="Draft deliberately. Publish clearly."
          description="Every published plan is immutable, attributable, and distinct from the working draft."
        />
        <EmptyState
          icon={NotebookPen}
          title="No plans yet"
          body="Plans are drafted against a client and approved workspace sources. Drafts stay private to you until you publish a version."
        />
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="Draft deliberately. Publish clearly."
        description="Every published plan is immutable, attributable, and distinct from the working draft."
        actions={<Button type="button">New plan</Button>}
      />
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Version</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plans.map((plan) => (
              <TableRow key={plan.client} className="hover:bg-paper">
                <TableCell>
                  <strong>{plan.client}</strong>
                </TableCell>
                <TableCell>{plan.name}</TableCell>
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
    </>
  );
}
