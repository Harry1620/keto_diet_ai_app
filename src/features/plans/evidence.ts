import { z } from "zod";

export const citedClaimSchema = z.object({
  statement: z.string().min(1),
  sourceVersionId: z.string().min(1),
  chunkId: z.string().min(1),
  page: z.number().int().positive().optional(),
  timestampSeconds: z.number().nonnegative().optional(),
});

export const assistedPlanDraftSchema = z.object({
  title: z.string().min(1),
  sections: z
    .array(
      z.object({
        key: z.string().min(1),
        content: z.string(),
        claims: z.array(citedClaimSchema),
        missingEvidence: z.array(z.string()),
      }),
    )
    .min(1),
  provenance: z.object({
    model: z.string().min(1),
    promptVersion: z.string().min(1),
    generatedAt: z.number().int().positive(),
  }),
});
export type AssistedPlanDraft = z.infer<typeof assistedPlanDraftSchema>;

export function evidenceCoverage(draft: AssistedPlanDraft) {
  const blockedSections = draft.sections
    .filter((section) => section.missingEvidence.length > 0 || section.claims.length === 0)
    .map((section) => section.key);
  return { publishable: blockedSections.length === 0, blockedSections };
}

export type PlanRecord = {
  status: "draft" | "review" | "approved" | "published";
  approvedBy?: string;
  approvedAt?: number;
  publishedAt?: number;
};
export function isClientVisiblePlan(plan: PlanRecord) {
  return (
    plan.status === "published" && Boolean(plan.approvedBy && plan.approvedAt && plan.publishedAt)
  );
}
