import { CohereClient } from "cohere-ai";
import type { Hit } from "./pinecone";

export const RERANK_MODEL = "rerank-v4.0-fast";

export async function rerank(query: string, hits: Hit[], topN: number): Promise<Hit[]> {
  const token = process.env.COHERE_API_KEY;
  if (!token) throw new Error("COHERE_API_KEY is missing");
  const response = await new CohereClient({ token }).v2.rerank({
    model: RERANK_MODEL,
    query,
    documents: hits.map((h) => `${h.title} - ${h.section}\n${h.text}`),
    topN: Math.min(topN, hits.length),
  });
  return response.results.map((r) => ({ ...hits[r.index], score: r.relevanceScore }));
}
