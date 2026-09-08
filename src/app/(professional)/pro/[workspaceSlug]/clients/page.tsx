import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

export default function ClientsPage() {
  return (
    <>
      <PageHeading
        title="Your caseload, clearly sorted."
        description="Find the relationship, recent signal, and next action without opening five screens."
        actions={<Button type="button">Invite client</Button>}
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
