import { z } from "zod";
import { profileSchema } from "./profile";

// Read compatibility for development profiles saved before type and role were separated.
// All new writes use profileSchema; a legacy profile is replaced on its next save.
const legacyProfileSchema = z.object({
  age: z.number(),
  gender: z.enum(["female", "male", "nonbinary", "prefer_not_to_say"]),
  language: z.string(),
  role: z.enum(["personal", "professional", "trainer", "client"]),
  professionalRole: z.enum(["dietitian", "coach"]).optional(),
});

export function readStoredProfile(displayName: string, stored: unknown) {
  const current = profileSchema.safeParse({
    ...(typeof stored === "object" && stored !== null ? stored : {}),
    displayName,
  });
  if (current.success) {
    const { displayName: _name, ...profile } = current.data;
    return profile;
  }
  if (typeof stored === "object" && stored !== null && "type" in stored) return null;
  const legacy = legacyProfileSchema.safeParse(stored);
  if (!legacy.success) return null;
  const { role: oldType, professionalRole, ...details } = legacy.data;
  const type = oldType === "trainer" ? "professional" : oldType;
  const converted = profileSchema.safeParse({
    ...details,
    displayName,
    type,
    role: type === "professional" ? professionalRole : undefined,
  });
  // Never invent a professional role for an old trainer account; require onboarding.
  if (!converted.success) return null;
  const { displayName: _name, ...profile } = converted.data;
  return profile;
}
