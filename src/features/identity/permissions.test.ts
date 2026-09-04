import { describe, expect, it } from "vitest";
import { assertPermission, can } from "./permissions";

describe("workspace permissions", () => {
  it("keeps publishing away from assistants", () =>
    expect(can("assistant", "plans:publish")).toBe(false));
  it("allows owners to manage members", () =>
    expect(() => assertPermission("owner", "members:manage")).not.toThrow());
});
