import type { CaseloadRow } from "@convex/clients";
import { InvitationRevokeButton } from "@/components/features/invitation-revoke-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUS_TONE = {
  invited: "info",
  active: "ready",
  paused: "attention",
  ended: "quiet",
} as const;

const STATUS_LABEL = {
  invited: "Invited",
  active: "Active",
  paused: "Paused",
  ended: "Ended",
} as const;

function initials(name: string) {
  const letters = name
    .replace(/@.*$/, "")
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]);
  return (letters.join("") || name.slice(0, 2)).toUpperCase();
}

/** Whole days between now and a timestamp, negative in the past. */
function days(timestamp: number) {
  return Math.round((timestamp - Date.now()) / 86_400_000);
}

function sinceLabel(timestamp: number | null) {
  if (timestamp === null) return null;
  const elapsed = -days(timestamp);
  if (elapsed <= 0) return "Today";
  if (elapsed === 1) return "Yesterday";
  return `${elapsed} days ago`;
}

function expiryLabel(timestamp: number) {
  const remaining = days(timestamp);
  if (remaining <= 0) return "Expires today";
  return `Expires in ${remaining} day${remaining === 1 ? "" : "s"}`;
}

export function CaseloadTable({ rows }: { rows: CaseloadRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Client</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Program</TableHead>
          <TableHead>Last check-in</TableHead>
          <TableHead>Open tasks</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const since = sinceLabel(row.lastCheckInAt);
          return (
            <TableRow className="hover:bg-paper" key={row.clientId}>
              <TableCell>
                <div className="flex items-center gap-[11px]">
                  <Avatar>
                    <AvatarFallback>{initials(row.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <strong className="block">{row.name}</strong>
                    {row.email && row.email !== row.name && (
                      <small className="block text-ink-soft">{row.email}</small>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge tone={STATUS_TONE[row.status]}>{STATUS_LABEL[row.status]}</Badge>
                {/* An outstanding invite expires; saying when is the difference between
                    waiting patiently and waiting on something already dead. */}
                {row.invitationExpiresAt !== null && (
                  <small className="mt-1 block text-ink-soft">
                    {expiryLabel(row.invitationExpiresAt)}
                  </small>
                )}
                {row.consentStatus === "pending" && (
                  <small className="mt-1 block text-ink-soft">Consent pending</small>
                )}
              </TableCell>
              <TableCell>{row.program ?? <span className="text-ink-soft">—</span>}</TableCell>
              <TableCell>
                {since ?? <span className="text-ink-soft">No check-ins yet</span>}
              </TableCell>
              <TableCell className="tabular-nums">
                {row.openTasks === 0 ? <span className="text-ink-soft">—</span> : row.openTasks}
              </TableCell>
              <TableCell className="text-right">
                {/* Only an outstanding invitation can be deleted; a connected client is
                    ended through the relationship, not by removing an invite. */}
                {row.invitationId && (
                  <InvitationRevokeButton
                    email={row.email ?? row.name}
                    invitationId={row.invitationId}
                  />
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
