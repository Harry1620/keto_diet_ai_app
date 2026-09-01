export type PlanSection = { key: string; title: string; content: string };
export type PlanDraft = {
  id: string;
  relationshipId: string;
  title: string;
  sections: PlanSection[];
  updatedAt: number;
};
export type PublishedPlan = Readonly<{
  id: string;
  relationshipId: string;
  version: number;
  title: string;
  sections: readonly Readonly<PlanSection>[];
  publishedBy: string;
  publishedAt: number;
}>;

export function publishPlan(
  draft: PlanDraft,
  previous: PublishedPlan | undefined,
  actorId: string,
  now = Date.now(),
): PublishedPlan {
  if (!draft.title.trim()) throw new Error("Plan title is required");
  if (draft.sections.length === 0 || draft.sections.some((section) => !section.content.trim()))
    throw new Error("Every plan needs complete sections");
  return Object.freeze({
    id: draft.id,
    relationshipId: draft.relationshipId,
    version: (previous?.version ?? 0) + 1,
    title: draft.title,
    sections: Object.freeze(draft.sections.map((section) => Object.freeze({ ...section }))),
    publishedBy: actorId,
    publishedAt: now,
  });
}
