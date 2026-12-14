"use client";
import { useState } from "react";
import AnswerPanel, { type Result } from "./AnswerPanel";

export default function AskPanel() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (res.ok) setResult(data);
      else setError(data.error);
    } catch {
      setError("Request failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>2. Ask a question</h2>
      <form onSubmit={ask}>
        <input placeholder="Your question" value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button disabled={busy || !question.trim()}>{busy ? "Thinking..." : "Ask"}</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      {result && <AnswerPanel result={result} />}
    </section>
  );
}
