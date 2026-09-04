export const workflowKinds = [
  "ingest_pdf",
  "scrape_url",
  "transcribe_audio",
  "transcribe_video",
  "extract_blood_report",
] as const;
export type WorkflowKind = (typeof workflowKinds)[number];

export type WorkflowRequest = {
  kind: WorkflowKind;
  sourceId: string;
  workspaceId?: string;
  ownerId: string;
  idempotencyKey: string;
};
export type WorkflowResult =
  | { status: "succeeded"; outputId: string }
  | { status: "failed"; retryable: boolean; message: string };

export interface WorkflowRunner {
  run(request: WorkflowRequest, signal?: AbortSignal): Promise<WorkflowResult>;
}
