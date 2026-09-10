import { describe, expect, it } from "vitest";
import { readStoredProfile } from "./legacy-profile";
import { onboardingSchema, profileSchema } from "./profile";

const details = {
  displayName: "Test Person",
  age: 30,
  gender: "prefer_not_to_say",
  language: "en",
};

describe("account types and professional roles", () => {
  it.each(["dietitian", "coach"])("accepts a professional with the %s role", (role) => {
    expect(profileSchema.parse({ ...details, type: "professional", role })).toMatchObject({
      type: "professional",
      role,
    });
  });
  it.each(["personal", "client"])("does not assign a professional role to %s", (type) => {
    expect(profileSchema.safeParse({ ...details, type }).success).toBe(true);
    expect(profileSchema.safeParse({ ...details, type, role: "coach" }).success).toBe(false);
  });
  it("rejects missing professional roles and the old role-as-type payload", () => {
    expect(profileSchema.safeParse({ ...details, type: "professional" }).success).toBe(false);
    expect(
      profileSchema.safeParse({ ...details, role: "professional", professionalRole: "coach" })
        .success,
    ).toBe(false);
    expect(profileSchema.safeParse({ ...details, type: "trainer", role: "coach" }).success).toBe(
      false,
    );
  });
  it("requires a valid invitation and consent for client onboarding", () => {
    const profile = { ...details, type: "client" };
    expect(onboardingSchema.safeParse(profile).success).toBe(false);
    expect(
      onboardingSchema.safeParse({ ...profile, invitationCode: "a".repeat(48), consent: false })
        .success,
    ).toBe(false);
    expect(
      onboardingSchema.safeParse({ ...profile, invitationCode: "bad", consent: true }).success,
    ).toBe(false);
    expect(
      onboardingSchema.safeParse({ ...profile, invitationCode: "a".repeat(48), consent: true })
        .success,
    ).toBe(true);
  });
  it("allows non-client onboarding without hidden invitation fields", () => {
    expect(onboardingSchema.safeParse({ ...details, type: "personal" }).success).toBe(true);
    expect(
      onboardingSchema.safeParse({ ...details, type: "professional", role: "dietitian" }).success,
    ).toBe(true);
  });
});

describe("stored profile compatibility", () => {
  it("normalizes existing professional profiles without changing their profession", () => {
    expect(
      readStoredProfile(details.displayName, {
        ...details,
        role: "professional",
        professionalRole: "dietitian",
      }),
    ).toMatchObject({ type: "professional", role: "dietitian" });
    expect(readStoredProfile(details.displayName, { ...details, role: "client" })).toMatchObject({
      type: "client",
    });
  });
  it("does not invent a profession for a legacy Trainer profile", () => {
    expect(readStoredProfile(details.displayName, { ...details, role: "trainer" })).toBeNull();
  });
  it("does not reinterpret invalid new profiles as legacy profiles", () => {
    expect(
      readStoredProfile(details.displayName, {
        ...details,
        type: "client",
        role: "professional",
        professionalRole: "coach",
      }),
    ).toBeNull();
  });
  it("returns only the canonical fields for an existing new profile", () => {
    const profile = readStoredProfile(details.displayName, {
      ...details,
      type: "professional",
      role: "coach",
    });
    expect(profile).toMatchObject({ type: "professional", role: "coach" });
    expect(profile).not.toHaveProperty("displayName");
    expect(profile).not.toHaveProperty("professionalRole");
  });
});
