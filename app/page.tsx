import AskPanel from "../components/AskPanel";
import IngestPanel from "../components/IngestPanel";

export default function Home() {
  return (
    <main>
      <h1>Mini RAG</h1>
      <p>Add text, ask a question, get an answer with citations. This is a public demo: do not add private data.</p>
      <IngestPanel />
      <AskPanel />
    </main>
  );
}
