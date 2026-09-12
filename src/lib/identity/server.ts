import "server-only";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { api } from "@convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { notFound, redirect } from "next/navigation";
import { clerkConfigured } from "./clerk";

// The public tour. /pro/demo and /client/demo render sample data for visitors who
// have not signed in, so those routes never reach Clerk or Convex.
export const DEMO_SCOPE = "demo";

async function sessionToken() {
  const session = await auth();
  if (!session.userId) return null;
  const token = await session.getToken({ template: "convex" });
  if (!token) throw new Error("Could not establish your account session. Please sign in again.");
  return token;
}

export async function convexToken() {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  return token;
}

export async function currentAccount() {
  return fetchQuery(api.accounts.current, {}, { token: await convexToken() });
}

export async function requireProfile() {
  if (!clerkConfigured()) return null;
  const account = await currentAccount();
  if (!account) redirect("/onboarding");
  return account;
}

// A null account means demo mode: the portal renders sample data instead of records.
export async function requirePortal(kind: "personal" | "professional" | "client", scope?: string) {
  if (!clerkConfigured() || scope === DEMO_SCOPE) return null;
  // Personal has no scope segment, so a signed-out visitor gets the demo rather than
  // a sign-in wall. The scoped portals only reach here with a real workspace or
  // relationship id, which does require an account.
  if (!(await sessionToken())) {
    if (kind === "personal") return null;
    redirect("/sign-in");
  }
  const account = await requireProfile();
  if (!account) return null;
  if (kind === "professional") {
    const workspace = account.workspaces.find((w) => w?.slug === scope);
    if (!workspace) notFound();
    const clerk = await clerkClient();
    const memberships = await clerk.organizations.getOrganizationMembershipList({
      organizationId: workspace.clerkOrganizationId,
      userId: [account.user.clerkUserId],
    });
    if (!memberships.data.length) notFound();
  }
  if (kind === "client" && !account.relationships.some((r) => r._id === scope)) notFound();
  return account;
}
