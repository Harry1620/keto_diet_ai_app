export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-[34px] flex flex-col items-start justify-between gap-7 md:flex-row md:items-end">
      <div>
        <h1 className="max-w-[780px] text-pretty font-display text-[clamp(2.35rem,4vw,4.8rem)] font-[720] leading-[0.98] tracking-[-0.04em]">
          {title}
        </h1>
        <p className="mt-3.5 max-w-[62ch] text-base text-ink-soft">{description}</p>
      </div>
      {actions ? (
        <div className="flex w-full shrink-0 gap-2.5 md:w-auto [&>*]:flex-1 md:[&>*]:flex-none">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
