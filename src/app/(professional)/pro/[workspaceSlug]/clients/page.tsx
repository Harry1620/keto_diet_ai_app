import { api } from "@convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { UserPlus } from "lucide-react";
import { CaseloadTable } from "@/components/features/caseload-table";
import { ClientInvitationForm } from "@/components/features/client-invitation-form";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeading } from "@/components/ui/page-heading";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { demoClients } from "@/lib/demo-data";
import { convexToken, requirePortal } from "@/lib/identity/server";

const HEADING = {
  title: "Your caseload, clearly sorted.",
  description:
    "Find the relationship, recent signal, and next action without opening five screens.",
};

/** Plain-language count so the table has a stated scope rather than an implied one. */
function summary(total: number, invited: number) {
  const clients = `${total} ${total === 1 ? "client" : "clients"}`;
  if (invited === 0) return clients;
  return `${clients} · ${invited} ${invited === 1 ? "invitation" : "invitations"} outstanding`;
}

export default async function ClientsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const account = await requirePortal("professional", workspaceSlug);

  if (account) {
    const { rows } = await fetchQuery(
      api.clients.caseload,
      { workspaceSlug },
      { token: await convexToken() },
    );
    const invited = rows.filter((row) => row.status === "invited").length;

    return (
      <>
        <PageHeading {...HEADING} />
        {/* The invitation form is the only way a client enters the caseload, so it
            lives with the caseload rather than pinned above every workspace page. */}
        <ClientInvitationForm workspaceSlug={workspaceSlug} />
        {rows.length === 0 ? (
          <EmptyState
            icon={UserPlus}
            title="No clients yet"
            body="Create an invitation above and share the code. Your client appears here as soon as it is created, and moves to active once they accept."
          />
        ) : (
          <Card>
            <p className="mb-[18px] text-detail text-ink-soft">{summary(rows.length, invited)}</p>
            <CaseloadTable rows={rows} />
          </Card>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeading {...HEADING} actions={<Button type="button">Invite client</Button>} />
      <Card>
        <div className="mb-[18px] flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
          <label className="flex-1">
            <span className="sr-only">Filter clients</span>
            <Input placeholder="Filter clients…" />
          </label>
          <Select aria-label="Client status" className="w-full sm:w-auto">
            <option>All statuses</option>
            <option>Needs check-in</option>
            <option>On track</option>
          </Select>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead>Program</TableHead>
              <TableHead>Last check-in</TableHead>
              <TableHead>Readiness</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {demoClients.map((client) => (
              <TableRow key={client.id} className="hover:bg-paper">
                <TableCell>
                  <div className="flex items-center gap-[11px]">
                    <Avatar>
                      <AvatarFallback>{client.initials}</AvatarFallback>
                    </Avatar>
                    <div>
                      <strong className="block">{client.name}</strong>
                      <small className="block text-ink-soft">{client.id}</small>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{client.program}</TableCell>
                <TableCell>{client.lastCheckIn}</TableCell>
                <TableCell>{client.readiness}%</TableCell>
                <TableCell>
                  <Badge tone={client.status === "On track" ? "ready" : "attention"}>
                    {client.status}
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
