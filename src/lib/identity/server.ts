import "server-only";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { api } from "@convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { notFound, redirect } from "next/navigation";
import { clerkConfigured } from "./clerk";

export async function convexToken() {
  const session = await auth();
  if (!session.userId) redirect("/sign-in");
  const token = await session.getToken({ template: "convex" });
  if (!token) throw new Error("Could not establish your account session. Please sign in again.");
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

export async function requirePortal(kind: "personal" | "professional" | "client", scope?: string) {
  const account = await requireProfile();
  if (!account) return null;
  if (kind === "professional" && !account.workspaces.some((w) => w?.slug === scope)) notFound();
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
