import { describe, expect, it } from "vitest";
import { onboardingSchema, profileSchema, profileUpdateSchema } from "./profile";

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
  it("rejects missing professional roles and unsupported account types", () => {
    expect(profileSchema.safeParse({ ...details, type: "professional" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...details, type: "unsupported" }).success).toBe(false);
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

describe("account type is fixed after setup", () => {
  const profiles = [
    { ...details, type: "personal" as const },
    { ...details, type: "professional" as const, role: "coach" as const },
    { ...details, type: "client" as const },
  ];
  it.each(profiles)("allows initial setup for $type", (profile) => {
    expect(profileUpdateSchema().safeParse(profile).success).toBe(true);
  });
  for (const existing of profiles) {
    it.each(profiles.filter((profile) => profile.type !== existing.type))(
      `keeps the ${existing.type} type when $type is submitted`,
      (profile) => {
        const result = profileUpdateSchema(existing).parse(profile);
        expect(result).toMatchObject({ type: existing.type });
        if (existing.type !== "professional") expect(result.role).toBeUndefined();
      },
    );
  }
  it.each(profiles)("resolves the stored $type when no type is submitted", (profile) => {
    expect(profileUpdateSchema(profile).parse(details)).toMatchObject({ type: profile.type });
  });
  it("requires a type during initial setup", () => {
    const result = profileUpdateSchema().safeParse(details);
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues[0].message).toBe("Select how you'll use Nourish.");
  });
  it.each(profiles)("allows details to change for an existing $type account", (profile) => {
    const updated = { ...profile, displayName: "Updated Name", age: 42, language: "hi" };
    expect(profileUpdateSchema(profile).parse(updated)).toMatchObject(updated);
  });
  it("allows changing profession within a professional account", () => {
    expect(
      profileUpdateSchema({ type: "professional", role: "coach" }).parse({
        ...details,
        type: "professional",
        role: "dietitian",
      }).role,
    ).toBe("dietitian");
  });
});
