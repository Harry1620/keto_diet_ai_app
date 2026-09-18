import "server-only";
import { api } from "@convex/_generated/api";
import type { CaseloadRow } from "@convex/clients";
import { fetchQuery } from "convex/nextjs";
import { demoClients } from "@/lib/demo-data";
import { activeClient } from "@/lib/identity/active-client";
import { convexToken, requirePortal } from "@/lib/identity/server";

// The switcher needs a picker-sized list, the pages need the care signals behind the
// selected row. Both come from one read. Demo mode has no records, so the sample
// caseload stands in for the picker and no signals are reported.
async function caseload(workspaceSlug: string, demo: boolean) {
  if (demo)
    return {
      clients: demoClients.map(({ id, name }) => ({ id, name })),
      rows: [] as CaseloadRow[],
    };
  const { rows } = await fetchQuery(
    api.clients.caseload,
    { workspaceSlug },
    { token: await convexToken() },
  );
  return { clients: rows.map((row) => ({ id: row.clientId as string, name: row.name })), rows };
}

// Every professional page renders for one client, so they all resolve the same things:
// the account gate, the caseload, and which client is in view. `client` is undefined
// only while the caseload is empty, which each page renders as an invite.
export async function professionalScope(workspaceSlug: string) {
  const account = await requirePortal("professional", workspaceSlug);
  const { clients, rows } = await caseload(workspaceSlug, !account);
  const client = await activeClient(clients);
  return {
    account,
    clients,
    client,
    row: rows.find((row) => row.clientId === client?.id) ?? null,
    demo: !account,
  };
}
