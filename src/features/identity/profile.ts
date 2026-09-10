import { z } from "zod";

export const languages = {
  en: "English",
  hi: "Hindi",
  mr: "Marathi",
  gu: "Gujarati",
  ta: "Tamil",
  te: "Telugu",
  kn: "Kannada",
  ml: "Malayalam",
  bn: "Bengali",
  pa: "Punjabi",
} as const;
export const profileSchema = z
  .object({
    displayName: z.string().trim().min(2, "Enter your name.").max(100),
    age: z
      .number({ error: "Enter a valid age." })
      .int()
      .min(1, "Enter a valid age.")
      .max(120, "Enter a valid age."),
    gender: z.enum(["female", "male", "nonbinary", "prefer_not_to_say"], {
      error: "Select your gender.",
    }),
    language: z.enum(
      Object.keys(languages) as [keyof typeof languages, ...(keyof typeof languages)[]],
    ),
    type: z.enum(["personal", "professional", "client"]),
    role: z.enum(["dietitian", "coach"], { error: "Choose your professional role." }).optional(),
  })
  .superRefine((profile, ctx) => {
    if (profile.type === "professional" && !profile.role) {
      ctx.addIssue({
        code: "custom",
        path: ["role"],
        message: "Choose your professional role.",
      });
    }
    if (profile.type !== "professional" && profile.role) {
      ctx.addIssue({
        code: "custom",
        path: ["role"],
        message: "Professional roles are only available for Professional accounts.",
      });
    }
  });
export type ProfileInput = z.infer<typeof profileSchema>;

export function profileUpdateSchema(existingType?: ProfileInput["type"]) {
  return profileSchema.refine((profile) => !existingType || profile.type === existingType, {
    path: ["type"],
    message: "Your account type cannot be changed after setup.",
  });
}

export const onboardingSchema = profileSchema
  .safeExtend({
    invitationCode: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{48}$/, "Enter the invitation code your professional shared.")
      .optional(),
    consent: z.boolean().optional(),
  })
  .superRefine((profile, ctx) => {
    if (profile.type !== "client") return;
    if (!profile.invitationCode || !/^[a-f0-9]{48}$/.test(profile.invitationCode)) {
      ctx.addIssue({
        code: "custom",
        path: ["invitationCode"],
        message: "Enter the invitation code your professional shared.",
      });
    }
    if (!profile.consent) {
      ctx.addIssue({
        code: "custom",
        path: ["consent"],
        message: "Confirm the professional connection.",
      });
    }
  });
export type OnboardingInput = z.infer<typeof onboardingSchema>;
