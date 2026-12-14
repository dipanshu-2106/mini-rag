import { embedQuery } from "../../../lib/embed";
import { generateAnswer, NO_ANSWER } from "../../../lib/llm";
import { mmr } from "../../../lib/mmr";
import { searchChunks } from "../../../lib/pinecone";
import { rerank } from "../../../lib/rerank";

export const maxDuration = 60;

const RETRIEVE_K = 20;
const MMR_K = 10;
const RERANK_K = 5;
const MIN_SCORE = Number(process.env.RERANK_MIN_SCORE || 0.15);

// Assumed list prices in USD. The demo itself runs on free tiers.
const PRICE = { embedPerToken: 0.2 / 1e6, rerankPerCall: 0.002, inPerToken: 0.15 / 1e6, outPerToken: 0.6 / 1e6 };

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question) return Response.json({ error: "Question is empty." }, { status: 400 });
  if (question.length > 1000) return Response.json({ error: "Question is too long." }, { status: 413 });

  const timings: Record<string, number> = {};
  const timed = async <T>(name: string, task: () => Promise<T>): Promise<T> => {
    const start = Date.now();
    const result = await task();
    timings[name] = Date.now() - start;
    return result;
  };

  try {
    const vector = await timed("embed", () => embedQuery(question));
    const candidates = await timed("retrieve", () => searchChunks(vector, RETRIEVE_K));
    const diverse = mmr(candidates, MMR_K);

    const ranked = diverse.length ? await timed("rerank", () => rerank(question, diverse, RERANK_K)) : [];
    const sources = ranked.filter((s) => s.score >= MIN_SCORE);

    const result = sources.length
      ? await timed("llm", () => generateAnswer(question, sources))
      : { answer: NO_ANSWER, inputTokens: 0, outputTokens: 0 };

    const cost =
      Math.ceil(question.length / 4) * PRICE.embedPerToken +
      (diverse.length ? PRICE.rerankPerCall : 0) +
      result.inputTokens * PRICE.inPerToken +
      result.outputTokens * PRICE.outPerToken;

    console.log(`query candidates=${candidates.length} sources=${sources.length}`, timings);
    return Response.json({ ...result, sources, timings, cost });
  } catch (error) {
    console.error("query failed", error);
    return Response.json({ error: "Could not answer right now. Check the server logs." }, { status: 500 });
  }
}
