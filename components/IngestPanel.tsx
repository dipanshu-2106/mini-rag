"use client";
import { useState } from "react";

export default function IngestPanel() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [source, setSource] = useState<"paste" | "file">("paste");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function readFile(file?: File) {
    if (!file) return;
    if (file.size > 800_000) return setStatus("File is too large.");
    setText(await file.text());
    setTitle(file.name);
    setSource("file");
    setStatus("");
  }

  async function save() {
    setBusy(true);
    setStatus("Saving...");
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, text, source }),
      });
      const data = await res.json();
      setStatus(
        res.ok
          ? `Saved ${data.chunks} chunk(s), about ${data.tokens} tokens, in ${data.ms} ms. Wait about 10 seconds before asking.`
          : data.error,
      );
    } catch {
      setStatus("Request failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>1. Add a document</h2>
      <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea rows={8} placeholder="Paste text here" value={text}
        onChange={(e) => { setText(e.target.value); setSource("paste"); }} />
      <input type="file" accept=".txt,.md" onChange={(e) => readFile(e.target.files?.[0])} />
      <button onClick={save} disabled={busy || !text.trim()}>{busy ? "Saving..." : "Save document"}</button>
      <p role="status">{status}</p>
    </section>
  );
}
