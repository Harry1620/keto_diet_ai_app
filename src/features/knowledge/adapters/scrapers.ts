import type { ExtractedDocument } from "./types";

export type ScraperProvider = "exa" | "firecrawl" | "browser" | "manual";
export type ScrapeResult = ExtractedDocument & {
  canonicalUrl: string;
  retrievedAt: number;
  contentHash: string;
};

export interface ScraperAdapter {
  readonly provider: ScraperProvider;
  scrape(url: URL, signal?: AbortSignal): Promise<ScrapeResult>;
}

export class ScraperRegistry {
  constructor(private readonly adapters: ReadonlyMap<ScraperProvider, ScraperAdapter>) {}
  resolve(preference: readonly ScraperProvider[]) {
    for (const provider of preference) {
      const adapter = this.adapters.get(provider);
      if (adapter) return adapter;
    }
    throw new Error("No configured scraper matches the provider preference");
  }
}
