import { FileAudio, FileText, Link2, Video } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
import { StatusBadge } from "@/components/ui/status-badge";
import { demoSources } from "@/lib/demo-data";

const icons = { PDF: FileText, URL: Link2, VIDEO: Video, AUDIO: FileAudio };
export default function KnowledgePage() {
  return (
    <>
      <PageHeading
        title="Build from sources you trust."
        description="Add PDFs, web pages, audio, or video. Provider adapters keep ingestion replaceable."
        actions={
          <button className="button button-primary" type="button">
            Add source
          </button>
        }
      />
      <section className="source-board">
        {demoSources.map((source) => {
          const Icon = icons[source.type as keyof typeof icons];
          return (
            <article
              className={`source-card ${source.featured ? "source-feature" : "source-item"}`}
              key={source.id}
            >
              <span className="source-type">
                <Icon /> {source.type}
              </span>
              <h2>{source.title}</h2>
              <p>{source.detail}</p>
              <footer>
                <StatusBadge
                  tone={
                    source.status === "Approved"
                      ? "ready"
                      : source.status === "Processing"
                        ? "quiet"
                        : "info"
                  }
                >
                  {source.status}
                </StatusBadge>
                <button className="button button-quiet" type="button">
                  Open
                </button>
              </footer>
            </article>
          );
        })}
      </section>
    </>
  );
}
