import { BookOpen, FileAudio, FileText, Link2, Video } from "lucide-react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import { demoSources } from "@/lib/demo-data";
import { requirePortal } from "@/lib/identity/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Knowledge" };

const icons = { PDF: FileText, URL: Link2, VIDEO: Video, AUDIO: FileAudio };

export default async function KnowledgePage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const account = await requirePortal("professional", workspaceSlug);

  if (account) {
    return (
      <>
        <PageHeading
          title="Build from sources you trust."
          description="Add PDFs, web pages, audio, or video. Provider adapters keep ingestion replaceable."
        />
        <EmptyState
          icon={BookOpen}
          title="No sources yet"
          body="Add a PDF, web page, audio, or video file. Approved sources are the only evidence a plan can be drafted from, so this is the first step before writing one."
        />
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="Build from sources you trust."
        description="Add PDFs, web pages, audio, or video. Provider adapters keep ingestion replaceable."
        actions={<Button type="button">Add source</Button>}
      />
      {/* Evidence cards use a 12-column board and carry Document Lift, unlike flat panels. */}
      <section className="grid grid-cols-12 gap-4">
        {demoSources.map((source) => {
          const Icon = icons[source.type as keyof typeof icons];
          return (
            <article
              className={cn(
                "relative flex flex-col overflow-hidden rounded-xl bg-surface p-[22px] shadow-document",
                "after:absolute after:-bottom-[45px] after:-right-10 after:size-[140px] after:rounded-[48%_52%_39%_61%] after:border after:border-current after:opacity-[0.13] after:content-['']",
                source.featured
                  ? "col-span-12 min-h-[280px] bg-indigo-soft lg:col-span-7"
                  : "col-span-12 min-h-[190px] sm:col-span-6 lg:col-span-5 lg:[&:nth-child(n+4)]:col-span-4",
              )}
              key={source.id}
            >
              <span
                className={cn(
                  "flex items-center gap-2 text-caption font-extrabold",
                  source.featured ? "text-indigo" : "text-leaf",
                  "[&_svg]:w-4",
                )}
              >
                <Icon /> {source.type}
              </span>
              <h2 className="mb-2 mt-auto max-w-[20ch] text-[22px] tracking-heading">
                {source.title}
              </h2>
              <p className="text-xs text-ink-soft">{source.detail}</p>
              <footer className="mt-stack flex items-center justify-between gap-2.5">
                <Badge
                  tone={
                    source.status === "Approved"
                      ? "ready"
                      : source.status === "Processing"
                        ? "quiet"
                        : "info"
                  }
                >
                  {source.status}
                </Badge>
                <Button variant="quiet" type="button">
                  Open
                </Button>
              </footer>
            </article>
          );
        })}
      </section>
    </>
  );
}
