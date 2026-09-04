export type StatusTone = "ready" | "attention" | "quiet" | "info";

export function StatusBadge({
  children,
  tone = "quiet",
}: {
  children: React.ReactNode;
  tone?: StatusTone;
}) {
  return <span className={`status-badge status-${tone}`}>{children}</span>;
}
