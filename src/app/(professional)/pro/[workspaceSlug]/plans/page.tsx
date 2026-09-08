import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
