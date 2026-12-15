"use client";
import { useEffect, useRef, useState } from "react";
type Source = { id: string; title: string; section: string; position: number; text: string; score: number };
type Message = { role: "user" | "ai"; text: string; error?: boolean; sources?: Source[]; meta?: string };
type Chat = { id: string; title: string; messages: Message[]; pinned?: boolean };
const KEY = "mini-rag-chats";
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export default function ChatPanel() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [full, setFull] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const end = useRef<HTMLDivElement>(null);
  // Chat history lives in this browser only.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setChats(saved);
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    // Keep every pinned chat and the 30 newest others.
    let others = 0;
    const keep = chats.filter((c) => c.pinned || others++ < 30);
    try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch {}
  }, [chats, loaded]);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [full]);
  const active = chats.find((c) => c.id === activeId) ?? null;
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [active?.messages.length, busy]);
  function flash(message: string) {
    setNote(message);
    setTimeout(() => setNote(""), 2500);
  }
  function togglePin() {
    if (!active) return;
    setChats((prev) => prev.map((c) => (c.id === active.id ? { ...c, pinned: !c.pinned } : c)));
    flash(active.pinned ? "Unpinned" : "Pinned");
  }
  // Delete one chat from the history.
  function deleteChat(id: string) {
    const chat = chats.find((c) => c.id === id);
    if (!chat) return;
    if (chat.pinned && !window.confirm("This chat is pinned. Delete it anyway?")) return;
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setInput("");
    }
    flash("Chat deleted");
  }
  // Delete all chats that are not pinned.
  function clearHistory() {
    const count = chats.filter((c) => !c.pinned).length;
    if (!count || !window.confirm(`Delete ${count} chat(s)? Pinned chats are kept.`)) return;
    setChats((prev) => prev.filter((c) => c.pinned));
    if (active && !active.pinned) setActiveId(null);
    flash("History cleared");
  }
  // Share = send the conversation as text. There is no backend, so this is not a public link.
  async function shareChat() {
    if (!active) return;
    const text =
      `${active.title}\n\n` + active.messages.map((m) => `${m.role === "user" ? "Q" : "A"}: ${m.text}`).join("\n\n");
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: active.title, text });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      flash("Chat copied to clipboard");
    } catch {
      flash("Could not copy the chat");
    }
  }
  async function send(event: React.FormEvent) {
    event.preventDefault();
    const question = input.trim();
    if (!question || busy) return;
    const id = activeId ?? newId();
    const userMessage: Message = { role: "user", text: question };
    setChats((prev) =>
      prev.some((c) => c.id === id)
        ? prev.map((c) => (c.id === id ? { ...c, messages: [...c.messages, userMessage] } : c))
        : [{ id, title: question.slice(0, 40), messages: [userMessage] }, ...prev],
    );
    setActiveId(id);
    setInput("");
    setBusy(true);
    let reply: Message;
    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (res.ok) {
        const total = Object.values(data.timings as Record<string, number>).reduce((sum, ms) => sum + ms, 0);
        reply = {
          role: "ai",
          text: data.answer,
          sources: data.sources,
          meta: `${(total / 1000).toFixed(1)} s | ${data.inputTokens} in / ${data.outputTokens} out tokens | about $${data.cost.toFixed(5)}`,
        };
      } else {
        reply = { role: "ai", text: data.error || "Something went wrong.", error: true };
      }
    } catch {
      reply = { role: "ai", text: "Request failed. Try again.", error: true };
    }
    setChats((prev) => prev.map((c) => (c.id === id ? { ...c, messages: [...c.messages, reply] } : c)));
    setBusy(false);
  }
  function toggleSource(key: string) {
    setOpen((current) => (current === key ? null : key));
  }
  function withCitations(message: Message, index: number) {
    return message.text.split(/(\[\d+\])/g).map((part, i) => {
      const n = Number(part.match(/^\[(\d+)\]$/)?.[1]);
      if (!n || !message.sources?.[n - 1]) return part;
      const key = `${index}:${n}`;
      return (
        <button key={i} type="button" className={`cite${open === key ? " on" : ""}`} aria-label={`Show source ${n}`}
          onClick={() => toggleSource(key)}>{n}</button>
      );
    });
  }
  const pinnedChats = chats.filter((c) => c.pinned);
  const otherChats = chats.filter((c) => !c.pinned);
  const historyItem = (c: Chat) => (
    <div key={c.id} className="hrow">
      <button type="button" className={`item${c.id === activeId ? " on" : ""}`} onClick={() => setActiveId(c.id)}>
        {c.pinned && (
          <svg viewBox="0 0 24 24" aria-label="Pinned">
            <path d="M12 17v5" />
            <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
          </svg>
        )}
        <span className="t">{c.title}</span>
      </button>
      <button type="button" className="hdel" title="Delete chat" aria-label={`Delete chat ${c.title}`} onClick={() => deleteChat(c.id)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />
        </svg>
      </button>
    </div>
  );
  return (
    <section className={`card chatcard${full ? " full" : ""}`} aria-label="Chat">
      <aside className="hist">
        <button type="button" className="new" onClick={() => { setActiveId(null); setInput(""); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>New chat
        </button>
        {chats.length === 0 && <p className="none">No chats yet</p>}
        {pinnedChats.length > 0 && <div className="label">Pinned</div>}
        {pinnedChats.map(historyItem)}
        {otherChats.length > 0 && <div className="label">History</div>}
        {otherChats.map(historyItem)}
        {otherChats.length > 0 && (
          <button type="button" className="clearall" onClick={clearHistory}>Clear history</button>
        )}
      </aside>
      <div className="chat">
        <div className="chathead">
          <span className="title">{active?.title ?? "New chat"}</span>
          <small className="note" role="status">{note}</small>
          <div className="tools">
            <button type="button" className={`icon${active?.pinned ? " on" : ""}`} disabled={!active}
              aria-label={active?.pinned ? "Unpin chat" : "Pin chat"} aria-pressed={!!active?.pinned} onClick={togglePin}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 17v5" />
                <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
              </svg>
            </button>
            <button type="button" className="icon" disabled={!active} aria-label="Share chat" onClick={shareChat}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
              </svg>
            </button>
            <button type="button" className="icon" aria-label={full ? "Exit full screen" : "Full screen chat"} onClick={() => setFull(!full)}>
              {full ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" /></svg>
              )}
            </button>
          </div>
        </div>
        <div className="msgs" aria-live="polite">
          {!active && !busy && (
            <div className="empty"><b>Ask your first question</b>Answers include citations from your documents.</div>
          )}
          {active?.messages.map((m, index) =>
            m.role === "user" ? (
              <div key={index} className="q">{m.text}</div>
            ) : (
              <div key={index} className={`a${m.error ? " err" : ""}`}>
                <p>{withCitations(m, index)}</p>
                {m.sources && m.sources.length > 0 && (
                  <div className="srcs">
                    {m.sources.map((s, i) => {
                      const key = `${index}:${i + 1}`;
                      return (
                        <button key={s.id} type="button" className={`src${open === key ? " on" : ""}`} aria-expanded={open === key}
                          onClick={() => toggleSource(key)}>
                          [{i + 1}] {s.title} - {s.section}
                        </button>
                      );
                    })}
                  </div>
                )}
                {m.sources?.map((s, i) =>
                  open === `${index}:${i + 1}` ? (
                    <p key={s.id} className="snippet">
                      <b>Source {i + 1}, chunk {s.position + 1}, score {s.score.toFixed(2)}</b>
                      {s.text}
                    </p>
                  ) : null,
                )}
                {m.meta && <small className="meta">{m.meta}</small>}
              </div>
            ),
          )}
          {busy && <div className="a typing" role="status">Retrieving, reranking and writing the answer...</div>}
          <div ref={end} />
        </div>
        <form className="composer" onSubmit={send}>
          <input aria-label="Ask a question" placeholder="Ask about your documents" value={input} maxLength={1000}
            onChange={(e) => setInput(e.target.value)} />
          <button className="send" aria-label="Send question" disabled={busy || !input.trim()}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        </form>
      </div>
    </section>
  );
}