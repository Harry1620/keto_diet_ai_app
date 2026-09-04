import { describe, expect, it } from "vitest";
import { canAccessFile } from "./access";

describe("file authorization", () => {
  it("requires both tenant and relationship scope", () => {
    const principal = { userId: "user_1", workspaceIds: ["work_1"], relationshipIds: ["rel_1"] };
    expect(
      canAccessFile(
        {
          type: "relationship",
          workspaceId: "work_1",
          clientId: "client_1",
          relationshipId: "rel_1",
        },
        principal,
      ),
    ).toBe(true);
    expect(
      canAccessFile(
        {
          type: "relationship",
          workspaceId: "work_2",
          clientId: "client_1",
          relationshipId: "rel_1",
        },
        principal,
      ),
    ).toBe(false);
  });
});
