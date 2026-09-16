import { Send } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { demoConversations } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

export function MessageWorkspace({ professional = false }: { professional?: boolean }) {
  return (
    <section
      className="grid min-h-[620px] grid-cols-1 overflow-hidden rounded-xl border border-line bg-surface md:grid-cols-[310px_minmax(0,1fr)]"
      aria-label="Messages"
    >
      <aside className="hidden border-r border-line md:block">
        <header className="border-b border-line p-5">
          <h2 className="text-base">Conversations</h2>
        </header>
        {demoConversations.map((conversation) => (
          <div
            className={cn(
              "grid grid-cols-[38px_1fr_auto] gap-2.5 border-b border-line px-[18px] py-[15px]",
              conversation.active && "bg-surface-strong",
            )}
            key={conversation.name}
          >
            <Avatar>
              <AvatarFallback>{conversation.initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <strong>{conversation.name}</strong>
              <p className="truncate text-caption text-ink-soft">{conversation.preview}</p>
            </div>
            <small className="text-caption text-ink-soft">{conversation.time}</small>
          </div>
        ))}
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="border-b border-line p-5">
          <h2 className="text-base">{professional ? "Aarav Mehta" : "Dr. Ananya"}</h2>
        </header>
        <div className="grid flex-1 content-end gap-[13px] px-3.5 py-[18px] sm:p-7">
          <p className="max-w-[88%] rounded-[14px_14px_14px_4px] bg-surface-strong px-[15px] py-3 text-detail sm:max-w-[min(520px,80%)]">
            How did the breakfast swap feel this morning?
          </p>
          <p className="ml-auto max-w-[88%] rounded-[14px_14px_4px_14px] bg-leaf px-[15px] py-3 text-detail text-white sm:max-w-[min(520px,80%)]">
            Much easier. I stayed full until lunch and had no energy dip.
          </p>
          <p className="max-w-[88%] rounded-[14px_14px_14px_4px] bg-surface-strong px-[15px] py-3 text-detail sm:max-w-[min(520px,80%)]">
            Good signal. Keep it unchanged for three days so we can compare your check-ins.
          </p>
        </div>
        <form className="flex gap-2.5 border-t border-line p-[18px]">
          <label className="sr-only" htmlFor="message">
            Message
          </label>
          <Input className="flex-1" id="message" placeholder="Write a message…" />
          <Button type="button">
            <Send size={17} /> Send
          </Button>
        </form>
      </div>
    </section>
  );
}
