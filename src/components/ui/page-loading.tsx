export function PageLoading() {
  return (
    <div
      className="flex min-h-[50vh] items-center justify-center gap-2"
      role="status"
      aria-label="Loading Nourish"
    >
      <span className="size-[9px] animate-pulse-dot rounded-full bg-leaf" />
      <span className="size-[9px] animate-pulse-dot rounded-full bg-leaf [animation-delay:150ms]" />
      <span className="size-[9px] animate-pulse-dot rounded-full bg-leaf [animation-delay:300ms]" />
    </div>
  );
}
