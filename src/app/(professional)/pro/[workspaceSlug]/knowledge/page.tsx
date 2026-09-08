import { FileAudio, FileText, Link2, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { demoSources } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const icons = { PDF: FileText, URL: Link2, VIDEO: Video, AUDIO: FileAudio };

export default function KnowledgePage() {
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
                  "flex items-center gap-2 text-[11px] font-extrabold",
                  source.featured ? "text-indigo" : "text-leaf",
                  "[&_svg]:w-4",
                )}
              >
                <Icon /> {source.type}
              </span>
              <h2 className="mb-2 mt-auto max-w-[20ch] text-[22px] tracking-[-0.03em]">
                {source.title}
              </h2>
              <p className="text-xs text-ink-soft">{source.detail}</p>
              <footer className="mt-[18px] flex items-center justify-between gap-2.5">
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
