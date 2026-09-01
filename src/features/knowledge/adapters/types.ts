export type SourceKind = "pdf" | "url" | "audio" | "video";
export type ExtractedDocument = {
  title: string;
  text: string;
  language?: string;
  metadata: Record<string, string | number | boolean>;
};

export interface KnowledgeIngestionAdapter {
  readonly name: string;
  supports(kind: SourceKind): boolean;
  ingest(
    input: { kind: SourceKind; location: string; mediaType?: string },
    signal?: AbortSignal,
  ): Promise<ExtractedDocument>;
}

export class AdapterRegistry {
  constructor(private readonly adapters: readonly KnowledgeIngestionAdapter[]) {}
  resolve(kind: SourceKind) {
    const adapter = this.adapters.find((candidate) => candidate.supports(kind));
    if (!adapter) throw new Error(`No ingestion adapter supports ${kind}`);
    return adapter;
  }
}
