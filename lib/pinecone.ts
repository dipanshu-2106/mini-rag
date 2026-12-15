import { Pinecone } from "@pinecone-database/pinecone";
import type { Chunk } from "./chunk";
const FIELDS = ["chunk_text", "doc_id", "source", "title", "section", "position"];
const BATCH_SIZE = 50;
export type Hit = Omit<Chunk, "docId"> & { score: number };
function getIndex() {
  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey) throw new Error("PINECONE_API_KEY is missing");
  return new Pinecone({ apiKey }).index({ name: process.env.PINECONE_INDEX || "mini-rag" });
}
// Delete every chunk that belongs to one document.
export async function deleteDocument(docId: string): Promise<void> {
  const index = getIndex();
  try {
    await index.documents.delete({ filter: { doc_id: { $eq: docId } } });
  } catch (error) {
    // A brand new index has no namespace yet, so there is nothing to delete.
    if (!(error instanceof Error && error.name === "PineconeNotFoundError")) throw error;
  }
}
// Upsert strategy: delete the old chunks of this document, then write the new ones.
export async function saveChunks(chunks: Chunk[], vectors: number[][]): Promise<void> {
  const index = getIndex();
  await deleteDocument(chunks[0].docId);
  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    await index.documents.upsert({
      documents: chunks.slice(i, i + BATCH_SIZE).map((c, j) => ({
        _id: c.id,
        embedding: vectors[i + j],
        chunk_text: c.text,
        doc_id: c.docId,
        source: c.source,
        title: c.title,
        section: c.section,
        position: c.position,
      })),
    });
  }
}
export async function searchChunks(vector: number[], topK: number): Promise<Hit[]> {
  const response = await getIndex().documents.search({
    topK,
    scoreBy: [{ type: "dense_vector", fields: ["embedding"], values: vector }],
    includeFields: FIELDS,
  });
  return response.matches.map((m) => ({
    id: m._id,
    score: m._score ?? 0,
    text: String(m.chunk_text ?? ""),
    source: String(m.source ?? ""),
    title: String(m.title ?? ""),
    section: String(m.section ?? ""),
    position: Number(m.position ?? 0),
  }));
}