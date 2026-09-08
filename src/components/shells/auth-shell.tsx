import Link from "next/link";
import { BrandMark } from "@/components/site/brand-mark";

export function AuthShell({
  children,
  title,
  description,
}: {
  children: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <main className="grid min-h-screen grid-cols-1 md:grid-cols-[minmax(360px,0.8fr)_minmax(420px,1.2fr)]">
      <section className="relative grid content-center justify-items-center bg-surface p-10">
        <Link className="absolute left-8 top-7" href="/">
          <BrandMark />
        </Link>
        <div className="w-[min(420px,100%)]">
          <h1 className="text-[42px] leading-none tracking-[-0.04em]">{title}</h1>
          <p className="mb-7 mt-3.5 text-ink-soft">{description}</p>
          {children}
        </div>
      </section>
      <aside className="relative hidden place-items-center overflow-hidden bg-leaf text-white md:grid">
        <span
          aria-hidden="true"
          className="absolute -right-[12%] -top-[18%] aspect-square w-[58%] rotate-[28deg] rounded-[40%_60%_48%_52%] border border-white/35"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-[20%] -left-[14%] aspect-square w-[58%] -rotate-[18deg] rounded-[40%_60%_48%_52%] border border-white/35"
        />
        <blockquote className="relative z-10 max-w-[550px] p-[50px] text-[clamp(2rem,4vw,4.4rem)] font-[720] leading-[1.05] tracking-[-0.04em]">
          Care becomes clearer when the whole person stays visible.
        </blockquote>
      </aside>
    </main>
  );
}
