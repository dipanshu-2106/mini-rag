"use client";
import { useEffect, useRef, useState } from "react";
type Doc = {
  docId: string;
  title: string;
  source: "paste" | "file";
  chars: number;
  chunks: number;
  savedAt: number;
  text?: string;
};
const DOCS_KEY = "mini-rag-docs";
export default function IngestPanel() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [source, setSource] = useState<"paste" | "file">("paste");
  const [status, setStatus] = useState<{ ok?: boolean; message: string }>({ message: "" });
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  // The list of documents lives in this browser only (the index itself is shared).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DOCS_KEY) || "[]");
      if (Array.isArray(saved)) setDocs(saved);
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(DOCS_KEY, JSON.stringify(docs));
    } catch {
      // Storage is full: keep the list but drop the stored text.
      try {
        localStorage.setItem(DOCS_KEY, JSON.stringify(docs.map(({ text: _text, ...rest }) => rest)));
      } catch {}
    }
  }, [docs, loaded]);
  async function readFile(file?: File) {
    if (!file) return;
    if (!/\.(txt|md)$/i.test(file.name)) return setStatus({ ok: false, message: "Only .txt and .md files are supported." });
    if (file.size > 800_000) return setStatus({ ok: false, message: "File is too large (max 800 KB)." });
    setText(await file.text());
    setTitle(file.name);
    setSource("file");
    setStatus({ message: "" });
  }
  async function save() {
    setBusy(true);
    setStatus({ message: "Chunking, embedding and saving..." });
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, text, source }),
      });
      const data = await res.json();
      if (res.ok) {
        const doc: Doc = {
          docId: data.docId,
          title: data.title,
          source,
          chars: text.trim().length,
          chunks: data.chunks,
          savedAt: Date.now(),
          text: text.trim(),
        };
        // Saving the same title again replaces the old entry, like the index does.
        setDocs((prev) => [doc, ...prev.filter((d) => d.docId !== doc.docId)]);
      }
      setStatus({
        ok: res.ok,
        message: res.ok
          ? `Saved ${data.chunks} chunk(s), about ${data.tokens} tokens, in ${data.ms} ms. Wait about 10 seconds before asking.`
          : data.error,
      });
    } catch {
      setStatus({ ok: false, message: "Request failed. Try again." });
    } finally {
      setBusy(false);
    }
  }
  async function removeDoc(doc: Doc) {
    if (!window.confirm(`Delete "${doc.title}"? Its chunks will be removed from the index.`)) return;
    setDeleting(doc.docId);
    try {
      const res = await fetch("/api/documents", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docId: doc.docId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed.");
      setDocs((prev) => prev.filter((d) => d.docId !== doc.docId));
      if (viewing === doc.docId) setViewing(null);
      setStatus({ ok: true, message: `Deleted "${doc.title}". It can take a few seconds to disappear from answers.` });
    } catch (error) {
      setStatus({ ok: false, message: error instanceof Error ? error.message : "Delete failed." });
    } finally {
      setDeleting(null);
    }
  }
  return (
    <section className="card">
      <h2>1. Add a document</h2>
      <div
        className={`drop${over ? " over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); readFile(e.dataTransfer.files[0]); }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" /></svg>
        <b>{source === "file" && title ? title : "Drag and drop your file here"}</b>
        <small>{source === "file" && text ? `${text.length.toLocaleString("en-US")} characters ready` : ".txt or .md, up to 800 KB"}</small>
        <button type="button" className="btn secondary" onClick={() => picker.current?.click()}>Browse files</button>
        <input ref={picker} type="file" accept=".txt,.md" hidden onChange={(e) => readFile(e.target.files?.[0])} />
      </div>
      <details className="paste">
        <summary>Or paste text</summary>
        <label htmlFor="title">Title</label>
        <input id="title" placeholder="For example: Member Handbook" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label htmlFor="text">Text</label>
        <textarea id="text" rows={6} placeholder="Paste text here" value={text}
          onChange={(e) => { setText(e.target.value); setSource("paste"); }} />
        <p className="hint">{text.length.toLocaleString("en-US")} / 200,000 characters</p>
      </details>
      <div className="saverow">
        {status.message ? (
          <p role="status" className={`status ${status.ok === true ? "ok" : status.ok === false ? "bad" : ""}`}>{status.message}</p>
        ) : <span />}
        <button type="button" className="btn" onClick={save} disabled={busy || !text.trim()}>
          {busy ? "Saving..." : "Save document"}
        </button>
      </div>
      <div className="docs">
        <h3>Your documents ({docs.length})</h3>
        {docs.length === 0 ? (
          <p className="hint">
            No documents listed in this browser yet. Documents saved before this list existed do not show up here; save them again to list them.
          </p>
        ) : (
          <ul className="doclist">
            {docs.map((d) => (
              <li key={d.docId} className="docrow">
                <div className="docmeta">
                  <b title={d.title}>{d.title}</b>
                  <small>
                    {d.chunks} chunk(s) | {d.chars.toLocaleString("en-US")} characters | {new Date(d.savedAt).toLocaleDateString()}
                  </small>
                </div>
                <div className="docact">
                  <button type="button" className="btn secondary mini" aria-expanded={viewing === d.docId}
                    onClick={() => setViewing(viewing === d.docId ? null : d.docId)}>
                    {viewing === d.docId ? "Hide" : "View"}
                  </button>
                  <button type="button" className="btn secondary mini danger" disabled={deleting === d.docId}
                    onClick={() => removeDoc(d)}>
                    {deleting === d.docId ? "Deleting..." : "Delete"}
                  </button>
                </div>
                {viewing === d.docId && (
                  <pre className="docview">
                    {d.text ?? "The text is not stored in this browser (storage was full). The document is still saved for search."}
                  </pre>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}