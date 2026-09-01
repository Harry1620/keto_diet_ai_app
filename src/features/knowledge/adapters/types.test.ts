import { describe, expect, it } from "vitest";
import { defaultKnowledgeAdapters } from "./deferred";
import { AdapterRegistry } from "./types";

describe("knowledge adapter registry", () => {
  it("routes media without selecting a vendor", () =>
    expect(new AdapterRegistry(defaultKnowledgeAdapters).resolve("video").name).toBe(
      "media-transcriber",
    ));
});
