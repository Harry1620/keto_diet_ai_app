"use server";

import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { fetchMutation } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { type CheckInInput, checkInSchema } from "@/features/clients/check-ins";
import { convexToken } from "@/lib/identity/server";

export async function submitCheckIn(relationshipId: string, input: CheckInInput) {
  const token = await convexToken();
  const parsed = checkInSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    await fetchMutation(
      api.checkIns.submit,
      { relationshipId: relationshipId as Id<"relationships">, ...parsed.data },
      { token },
    );
    return { ok: true as const };
  } catch (error) {
    return {
      error:
        error instanceof ConvexError && typeof error.data === "string"
          ? error.data
          : "Your check-in could not be sent. Your answers are still here. Try again.",
    };
  }
}
