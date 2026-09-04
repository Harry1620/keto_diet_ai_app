import { describe, expect, it } from "vitest";
import { type ScraperAdapter, ScraperRegistry } from "./scrapers";

describe("scraper registry", () => {
  it("can prefer a free browser adapter over hosted vendors", () => {
    const browser = {
      provider: "browser",
      scrape: async () => {
        throw new Error("deferred");
      },
    } satisfies ScraperAdapter;
    expect(
      new ScraperRegistry(new Map([["browser", browser]])).resolve(["browser", "exa"]).provider,
    ).toBe("browser");
  });
});
