import { describe, expect, it } from "vitest";
import { publishPlan } from "./lifecycle";

describe("plan publication", () => {
  it("increments versions and snapshots sections", () => {
    const sections = [{ key: "meals", title: "Meals", content: "Three anchored meals" }];
    const published = publishPlan(
      { id: "plan_1", relationshipId: "rel_1", title: "Foundation", sections, updatedAt: 1 },
      undefined,
      "user_1",
      2,
    );
    sections[0].content = "mutated";
    expect(published.version).toBe(1);
    expect(published.sections[0].content).toBe("Three anchored meals");
  });
});
