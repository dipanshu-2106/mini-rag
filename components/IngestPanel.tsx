"use client";
import { useRef, useState } from "react";

export default function IngestPanel() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [source, setSource] = useState<"paste" | "file">("paste");
  const [status, setStatus] = useState<{ ok?: boolean; message: string }>({ message: "" });
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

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
    </section>
  );
}
