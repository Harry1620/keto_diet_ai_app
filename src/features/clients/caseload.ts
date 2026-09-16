import "server-only";
import { api } from "@convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { demoClients } from "@/lib/demo-data";
import { activeClient } from "@/lib/identity/active-client";
import { convexToken, requirePortal } from "@/lib/identity/server";

// The switcher and the pages under it need the same list, reduced to what a picker
// shows. Demo mode has no records behind it, so the sample caseload stands in.
export async function caseloadOptions(workspaceSlug: string, demo: boolean) {
  if (demo) return demoClients.map(({ id, name }) => ({ id, name }));
  const clients = await fetchQuery(
    api.clients.listForWorkspace,
    { workspaceSlug },
    { token: await convexToken() },
  );
  return clients.map(({ id, name }) => ({ id, name }));
}

// Every professional page renders for one client, so they all resolve the same three
// things: the account gate, the caseload, and which client is in view. `client` is
// undefined only while the caseload is empty, which each page renders as an invite.
export async function professionalScope(workspaceSlug: string) {
  const account = await requirePortal("professional", workspaceSlug);
  const clients = await caseloadOptions(workspaceSlug, !account);
  return { account, clients, client: await activeClient(clients), demo: !account };
}
