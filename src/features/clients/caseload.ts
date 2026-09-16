import "server-only";
import { api } from "@convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { demoClients } from "@/lib/demo-data";
import { convexToken } from "@/lib/identity/server";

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
