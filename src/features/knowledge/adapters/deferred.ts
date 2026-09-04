import type { ExtractedDocument, KnowledgeIngestionAdapter, SourceKind } from "./types";

export class DeferredIntegrationAdapter implements KnowledgeIngestionAdapter {
  constructor(
    public readonly name: string,
    private readonly kinds: readonly SourceKind[],
  ) {}
  supports(kind: SourceKind) {
    return this.kinds.includes(kind);
  }
  async ingest(): Promise<ExtractedDocument> {
    throw new Error(`${this.name} integration is not configured`);
  }
}

export const defaultKnowledgeAdapters = [
  new DeferredIntegrationAdapter("pdf-parser", ["pdf"]),
  new DeferredIntegrationAdapter("web-scraper", ["url"]),
  new DeferredIntegrationAdapter("media-transcriber", ["audio", "video"]),
] as const;
