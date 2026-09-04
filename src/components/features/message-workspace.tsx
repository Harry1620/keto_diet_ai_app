import { Send } from "lucide-react";
import { demoConversations } from "@/lib/demo-data";

export function MessageWorkspace({ professional = false }: { professional?: boolean }) {
  return (
    <section className="message-layout" aria-label="Messages">
      <aside className="conversation-list">
        <header>
          <h2>Conversations</h2>
        </header>
        {demoConversations.map((conversation) => (
          <div
            className={`conversation ${conversation.active ? "is-active" : ""}`}
            key={conversation.name}
          >
            <span className="person-avatar">{conversation.initials}</span>
            <div>
              <strong>{conversation.name}</strong>
              <p>{conversation.preview}</p>
            </div>
            <small>{conversation.time}</small>
          </div>
        ))}
      </aside>
      <div className="message-thread">
        <header>
          <h2>{professional ? "Aarav Mehta" : "Dr. Ananya"}</h2>
        </header>
        <div className="messages">
          <p className="message">How did the breakfast swap feel this morning?</p>
          <p className="message is-own">
            Much easier. I stayed full until lunch and had no energy dip.
          </p>
          <p className="message">
            Good signal. Keep it unchanged for three days so we can compare your check-ins.
          </p>
        </div>
        <form className="message-composer">
          <label className="sr-only" htmlFor="message">
            Message
          </label>
          <input className="field" id="message" placeholder="Write a message…" />
          <button className="button button-primary" type="button">
            <Send size={17} /> Send
          </button>
        </form>
      </div>
    </section>
  );
}
