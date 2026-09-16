export const authControlClass =
  "min-h-12 w-full rounded-[10px] border border-line bg-paper px-3.5 py-3 text-sm font-normal text-ink caret-leaf transition-colors duration-200 hover:border-line-strong focus:border-leaf focus:bg-surface disabled:cursor-not-allowed disabled:opacity-50";
export const authLabelClass = "grid gap-2 text-detail font-semibold";

export function AuthFieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="text-xs font-normal text-danger">
      {message}
    </p>
  ) : null;
}
