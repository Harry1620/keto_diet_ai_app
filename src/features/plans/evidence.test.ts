import { describe, expect, it } from "vitest";
import { evidenceCoverage, isClientVisiblePlan } from "./evidence";

describe("evidence-backed plans", () => {
  it("blocks sections without evidence", () => {
    expect(
      evidenceCoverage({
        title: "Plan",
        sections: [
          { key: "meals", content: "Draft", claims: [], missingEvidence: ["protein target"] },
        ],
        provenance: { model: "deferred", promptVersion: "v1", generatedAt: 1 },
      }).publishable,
    ).toBe(false);
  });
  it("never exposes drafts to clients", () => {
    expect(isClientVisiblePlan({ status: "draft" })).toBe(false);
    expect(
      isClientVisiblePlan({
        status: "published",
        approvedBy: "user_1",
        approvedAt: 1,
        publishedAt: 2,
      }),
    ).toBe(true);
  });
});
