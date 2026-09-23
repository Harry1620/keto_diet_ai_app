import { describe, expect, it, vi } from "vitest";
import { withConvexTemplate } from "./convex-token";

describe("withConvexTemplate", () => {
  it("requests the convex template even when the caller omits it", async () => {
    const getToken = vi.fn().mockResolvedValue("jwt");
    await expect(withConvexTemplate(getToken)({ skipCache: true })).resolves.toBe("jwt");
    expect(getToken).toHaveBeenCalledWith({ template: "convex", skipCache: true });
  });
  it("passes skipCache through unchanged", async () => {
    const getToken = vi.fn().mockResolvedValue(null);
    await withConvexTemplate(getToken)({ template: "convex" });
    expect(getToken).toHaveBeenCalledWith({ template: "convex", skipCache: undefined });
  });
});
