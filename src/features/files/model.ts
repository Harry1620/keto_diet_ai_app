import { z } from "zod";

export const storedFileSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  workspaceId: z.string().optional(),
  relationshipId: z.string().optional(),
  storageProvider: z.enum(["convex", "uploadthing"]),
  storageKey: z.string().min(1),
  originalName: z.string().min(1),
  mediaType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  purpose: z.enum(["blood_report", "knowledge_source", "message_attachment"]),
  createdAt: z.number().int().positive(),
});
export type StoredFile = z.infer<typeof storedFileSchema>;
