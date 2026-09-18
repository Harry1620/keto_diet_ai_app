"use server";

import { createHash, randomBytes } from "node:crypto";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { type ProfileInput, profileSchema } from "@/features/identity/profile";
import { convexToken } from "@/lib/identity/server";

function errorMessage(error: unknown) {
  return error instanceof ConvexError && typeof error.data === "string"
    ? error.data
    : "We couldn't save that change. Please try again.";
}
function hashCode(code: string) {
  if (!/^[a-f0-9]{48}$/.test(code.trim()))
    throw new ConvexError("Enter the invitation code your professional shared.");
  return createHash("sha256").update(code.trim()).digest("hex");
}

export async function previewInvitation(code: string) {
  const token = await convexToken();
  try {
    return {
      preview: await fetchQuery(api.invitations.preview, { tokenHash: hashCode(code) }, { token }),
    };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function completeProfile(input: ProfileInput, code: string, consent: boolean) {
  const token = await convexToken();
  try {
    const profile = profileSchema.safeParse(input);
    if (!profile.success) return { error: profile.error.issues[0].message };
    // Verify invitations before persisting profile details; acceptance rechecks atomically.
    if (profile.data.type === "client") {
      if (!consent) return { error: "Review your professional and confirm the connection." };
      await fetchQuery(api.invitations.preview, { tokenHash: hashCode(code) }, { token });
    }
    // Route on the persisted type; the backend keeps the type an existing account was set up with.
    const { type } = await fetchMutation(api.accounts.saveProfile, profile.data, { token });
    if (type === "client") {
      const id = await fetchMutation(
        api.invitations.accept,
        { tokenHash: hashCode(code), consent },
        { token },
      );
      return { destination: `/client/${id}` };
    }
    return { destination: type === "professional" ? "/professional-setup" : "/personal" };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function createInvitation(workspaceSlug: string, email: string) {
  const token = await convexToken();
  try {
    const code = randomBytes(24).toString("hex");
    await fetchMutation(
      api.invitations.create,
      { workspaceSlug, email, tokenHash: hashCode(code) },
      { token },
    );
    return { code };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function revokeInvitation(invitationId: Id<"clientInvitations">) {
  const token = await convexToken();
  try {
    await fetchMutation(api.invitations.revoke, { invitationId }, { token });
    return {};
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function finishProfessionalSetup(name: string) {
  const token = await convexToken();
  try {
    return { slug: await fetchMutation(api.accounts.provisionWorkspace, { name }, { token }) };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
