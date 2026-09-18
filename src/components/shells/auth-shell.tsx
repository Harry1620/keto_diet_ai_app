import { ArrowLeft, Check, Leaf } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/components/site/brand-mark";
import { cn } from "@/lib/utils";

type AuthStage = "sign-in" | "sign-up" | "profile";

export function AuthShell({
  children,
  title,
  description,
  stage = "sign-in",
}: {
  children: React.ReactNode;
  title: string;
  description: string;
  stage?: AuthStage;
}) {
  // Setup ends at the profile: a professional workspace is provisioned for the
  // account, so there is no workspace step to walk through.
  const step = stage === "sign-up" ? 0 : 1;
  return (
    <main className="relative isolate grid min-h-svh grid-cols-1 bg-paper" data-stage={stage}>
      <div
        className="pointer-events-none fixed bottom-0 right-0 -z-10 h-[75svh] w-screen opacity-[0.055] [mask-image:linear-gradient(to_bottom,transparent_25%,black)] lg:h-[min(86svh,980px)] lg:w-[min(50vw,760px)] lg:opacity-[0.16] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_right,transparent_8%,black_82%),linear-gradient(to_bottom,transparent,black_65%)]"
        aria-hidden="true"
      >
        <Image
          src="/images/nourish-keto-table.png"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover object-[left_70%]"
        />
      </div>
      <section
        className="relative z-10 flex min-h-svh min-w-0 flex-col px-5 pb-6 pt-7 min-[421px]:px-[clamp(24px,5vw,80px)]"
        aria-labelledby="auth-title"
      >
        <header className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-6">
          <BrandMark />
          <Link
            href="/"
            className="inline-flex items-center gap-[7px] text-caption text-ink-soft transition-colors duration-200 hover:text-leaf min-[421px]:text-xs"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Back to home
          </Link>
        </header>
        <div className="m-auto w-full max-w-[440px] py-[38px] min-[421px]:py-12">
          {stage !== "sign-in" && (
            <ol
              className="mb-[30px] flex list-none items-center justify-center gap-2 p-0 min-[421px]:gap-3"
              aria-label="Account setup progress"
            >
              {["Account", "Profile"].map((label, index) => (
                <li
                  key={label}
                  aria-current={index === step ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-[7px] text-caption font-semibold [&+li]:before:mr-[5px] [&+li]:before:h-px [&+li]:before:w-[clamp(12px,2vw,30px)] [&+li]:before:bg-line-strong [&+li]:before:content-['']",
                    index === step ? "text-leaf-deep" : "text-ink-soft",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-[22px] shrink-0 place-items-center rounded-full border text-[10px]",
                      index === step
                        ? "border-leaf bg-leaf text-surface"
                        : index < step
                          ? "border-transparent bg-leaf-soft text-leaf-deep"
                          : "border-line-strong",
                    )}
                  >
                    {index < step ? <Check size={12} aria-hidden="true" /> : index + 1}
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ol>
          )}
          <h1
            id="auth-title"
            className="m-0 text-balance text-center font-display text-[clamp(34px,3.5vw,48px)] font-action leading-[1.08] tracking-display"
          >
            {title}
          </h1>
          <p className="mx-auto mb-[30px] mt-4 max-w-[44ch] text-center text-copy-sm leading-[1.65] text-ink-soft">
            {description}
          </p>
          {children}
        </div>
        <footer className="flex items-center justify-center gap-2 text-xs text-ink-soft">
          <Leaf size={14} className="text-leaf" aria-hidden="true" />
          <span>Personal wellness. Professional care.</span>
        </footer>
      </section>
    </main>
  );
}
