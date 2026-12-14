import type { Hit } from "./pinecone";

const words = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);

// Jaccard similarity: shared words divided by all words.
function overlap(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const word of a) if (b.has(word)) shared++;
  return shared / (a.size + b.size - shared || 1);
}

// Maximal Marginal Relevance: keep relevant chunks, penalise near-duplicates.
// Relevance is the vector score; redundancy is the word overlap with chunks already picked.
export function mmr(hits: Hit[], limit: number, lambda = 0.7): Hit[] {
  const remaining = hits.map((hit) => ({ hit, words: words(hit.text) }));
  const picked: typeof remaining = [];

  while (picked.length < limit && remaining.length > 0) {
    let best = 0;
    let bestValue = -Infinity;
    remaining.forEach((candidate, i) => {
      const redundancy = Math.max(0, ...picked.map((p) => overlap(candidate.words, p.words)));
      const value = lambda * candidate.hit.score - (1 - lambda) * redundancy;
      if (value > bestValue) {
        best = i;
        bestValue = value;
      }
    });
    picked.push(...remaining.splice(best, 1));
  }

  return picked.map((p) => p.hit);
}
