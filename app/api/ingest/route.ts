import { chunkText } from "../../../lib/chunk";
import { embedDocuments } from "../../../lib/embed";
import { saveChunks } from "../../../lib/pinecone";
export const maxDuration = 60;
const MAX_CHARS = 200_000;
export async function POST(request: Request) {
  const started = Date.now();
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const title = (typeof body?.title === "string" && body.title.trim().slice(0, 200)) || "Untitled";
  const source = body?.source === "file" ? "file" : "paste";
  if (!text) return Response.json({ error: "Text is empty." }, { status: 400 });
  if (text.length > MAX_CHARS) {
    return Response.json({ error: `Text is too long (max ${MAX_CHARS} characters).` }, { status: 413 });
  }
  try {
    const chunks = chunkText(text, source, title);
    const vectors = await embedDocuments(chunks);
    await saveChunks(chunks, vectors);
    const ms = Date.now() - started;
    console.log(`ingest title="${title}" chunks=${chunks.length} ms=${ms}`);
    return Response.json({
      docId: chunks[0].docId,
      title,
      chunks: chunks.length,
      ms,
      tokens: Math.ceil(text.length / 4),
    });
  } catch (error) {
    console.error("ingest failed", error);
    return Response.json({ error: "Could not save the document. Check the server logs." }, { status: 500 });
  }
}