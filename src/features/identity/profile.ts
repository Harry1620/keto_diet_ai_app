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
    age: z.number().int().min(1, "Enter a valid age.").max(120, "Enter a valid age."),
    gender: z.enum(["female", "male", "nonbinary", "prefer_not_to_say"]),
    language: z.enum(
      Object.keys(languages) as [keyof typeof languages, ...(keyof typeof languages)[]],
    ),
    role: z.enum(["personal", "professional", "client"]),
    professionalRole: z.enum(["dietitian", "coach"]).optional(),
  })
  .superRefine((profile, ctx) => {
    if (profile.role === "professional" && !profile.professionalRole) {
      ctx.addIssue({
        code: "custom",
        path: ["professionalRole"],
        message: "Choose your professional role.",
      });
    }
    if (profile.role !== "professional" && profile.professionalRole) {
      ctx.addIssue({
        code: "custom",
        path: ["professionalRole"],
        message: "Professional roles are only available for Professional accounts.",
      });
    }
  });
export type ProfileInput = z.infer<typeof profileSchema>;
