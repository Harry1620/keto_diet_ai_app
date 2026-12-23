import { z } from "zod";

export const supportRequests = ["feedback", "message", "session"] as const;

export const checkInSchema = z.object({
  wins: z.string().trim().min(1, "Tell your professional what went well.").max(2000),
  blockers: z.string().trim().min(1, "Tell your professional where you got stuck.").max(2000),
  supportRequest: z.enum(supportRequests),
});
export type CheckInInput = z.infer<typeof checkInSchema>;
