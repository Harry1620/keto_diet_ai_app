export default function Loading() {
  return (
    <div
      className="flex min-h-screen items-center justify-center gap-2"
      role="status"
      aria-label="Loading Nourish"
    >
      <span className="size-[9px] animate-pulse-dot rounded-full bg-leaf" />
      <span className="size-[9px] animate-pulse-dot rounded-full bg-leaf [animation-delay:150ms]" />
      <span className="size-[9px] animate-pulse-dot rounded-full bg-leaf [animation-delay:300ms]" />
    </div>
  );
}
