export function idempotencyKey(scope: string, sourceId: string, operation: string, version = 1) {
  return [scope.trim(), sourceId.trim(), operation.trim(), `v${version}`].join(":");
}

export function shouldRetry(attempt: number, maximumAttempts: number, retryable: boolean) {
  return retryable && attempt < maximumAttempts;
}
