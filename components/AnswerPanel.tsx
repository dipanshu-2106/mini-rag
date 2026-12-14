export type Result = {
  answer: string;
  sources: { id: string; title: string; section: string; position: number; text: string; score: number }[];
  timings: Record<string, number>;
  inputTokens: number;
  outputTokens: number;
  cost: number;
};

export default function AnswerPanel({ result }: { result: Result }) {
  const total = Object.values(result.timings).reduce((sum, ms) => sum + ms, 0);
  return (
    <div>
      <h3>Answer</h3>
      <p className="answer">{result.answer}</p>
      <p className="meta">
        {total} ms ({Object.entries(result.timings).map(([k, v]) => `${k} ${v}`).join(", ")}) | tokens in{" "}
        {result.inputTokens}, out {result.outputTokens} | estimated cost ${result.cost.toFixed(5)}
      </p>
      {result.sources.length > 0 && <h3>Sources</h3>}
      {result.sources.map((s, i) => (
        <details key={s.id} open={i === 0}>
          <summary>
            [{i + 1}] {s.title} - {s.section} (chunk {s.position + 1}, score {s.score.toFixed(2)})
          </summary>
          <p>{s.text}</p>
        </details>
      ))}
    </div>
  );
}
