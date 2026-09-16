import { api } from "@convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { UserPlus } from "lucide-react";
import { ClientInvitationDialog } from "@/components/features/client-invitation-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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

function initials(name: string) {
  const letters = name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "");
  return letters.join("") || "?";
}

const heading = {
  title: "Your caseload, clearly sorted.",
  description:
    "Find the relationship, recent signal, and next action without opening five screens.",
};

export default async function ClientsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const account = await requirePortal("professional", workspaceSlug);

  // Demo mode has no records behind it, so the sample caseload stands in and the
  // invite button explains why it cannot create anything.
  if (!account) {
    return (
      <>
        <PageHeading
          {...heading}
          actions={<ClientInvitationDialog demo workspaceSlug={workspaceSlug} />}
        />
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

  const clients = await fetchQuery(
    api.clients.listForWorkspace,
    { workspaceSlug },
    { token: await convexToken() },
  );

  // Nothing to sort or filter yet: the first invitation is the only useful action.
  if (!clients.length) {
    return (
      <>
        <PageHeading {...heading} />
        <EmptyState
          icon={UserPlus}
          title="No clients yet"
          body="Invite your first client with a single-use code. They enter it after signing up, and their caseload row appears here."
          action={<ClientInvitationDialog workspaceSlug={workspaceSlug} label="Invite client" />}
        />
      </>
    );
  }

  return (
    <>
      <PageHeading
        {...heading}
        actions={<ClientInvitationDialog workspaceSlug={workspaceSlug} />}
      />
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => (
              <TableRow key={client.id} className="hover:bg-paper">
                <TableCell>
                  <div className="flex items-center gap-[11px]">
                    <Avatar>
                      <AvatarFallback>{initials(client.name)}</AvatarFallback>
                    </Avatar>
                    <strong className="block">{client.name}</strong>
                  </div>
                </TableCell>
                <TableCell>{client.email ?? "—"}</TableCell>
                <TableCell>
                  <Badge tone={client.status === "active" ? "ready" : "attention"}>
                    {client.status === "active"
                      ? "Active"
                      : client.status === "paused"
                        ? "Paused"
                        : "Invited"}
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
