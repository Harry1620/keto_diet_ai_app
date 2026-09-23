import type { RelationshipState } from "./relationships";

const plural = (count: number, word: string) => `${count} ${count === 1 ? word : `${word}s`}`;

/**
 * Plain-language count so the caseload table has a stated scope rather than an
 * implied one. Invited rows are not clients yet, so they are counted once, as
 * outstanding invitations, and never folded into the client total.
 */
export function caseloadSummary(rows: readonly { status: RelationshipState }[]) {
  const invited = rows.filter((row) => row.status === "invited").length;
  const clients = rows.length - invited;
  if (invited === 0) return plural(clients, "client");
  const invitations = `${plural(invited, "invitation")} outstanding`;
  if (clients === 0) return invitations;
  return `${plural(clients, "client")} · ${invitations}`;
}
