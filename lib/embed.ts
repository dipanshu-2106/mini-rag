import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-embedding-2";
export const DIMENSIONS = 768;
const BATCH_SIZE = 5;

async function embedOne(ai: GoogleGenAI, text: string): Promise<number[]> {
  const response = await ai.models.embedContent({
    model: MODEL,
    contents: text,
    config: { outputDimensionality: DIMENSIONS },
  });
  const values = response.embeddings?.[0]?.values;
  if (!values || values.length !== DIMENSIONS) throw new Error("Embedding failed");
  return values;
}

function client(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing");
  return new GoogleGenAI({ apiKey });
}

// One request per chunk: this model merges multiple inputs into a single vector.
export async function embedDocuments(docs: { title: string; text: string }[]): Promise<number[][]> {
  const ai = client();
  const vectors: number[][] = [];
  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    vectors.push(...(await Promise.all(batch.map((d) => embedOne(ai, `title: ${d.title} | text: ${d.text}`)))));
  }
  return vectors;
}

export async function embedQuery(query: string): Promise<number[]> {
  return embedOne(client(), `task: question answering | query: ${query}`);
}
