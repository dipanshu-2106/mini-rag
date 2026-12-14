import { createHash } from "node:crypto";

// Rough rule: 1 token is about 4 characters of English text.
const CHUNK_SIZE = 4000; // ~1000 tokens
const OVERLAP = 480; // ~120 tokens (12%)

export type Chunk = {
  id: string;
  docId: string;
  text: string;
  source: string;
  title: string;
  section: string;
  position: number;
};

// Prefer to cut at a paragraph, then a sentence, then a word.
function findCut(text: string, start: number, end: number): number {
  const earliest = start + Math.floor(CHUNK_SIZE * 0.6);
  for (const separator of ["\n\n", ". ", "\n", " "]) {
    const index = text.lastIndexOf(separator, end - separator.length);
    if (index >= earliest) return index + separator.length;
  }
  return end;
}

// The last markdown heading at or before this point.
function sectionAt(text: string, index: number): string {
  let section = "Introduction";
  for (const match of text.matchAll(/^#{1,6}\s+(.+)$/gm)) {
    if (match.index > index) break;
    section = match[1].trim();
  }
  return section;
}

export function chunkText(input: string, source: string, title: string): Chunk[] {
  const text = input.replace(/\r\n/g, "\n").trim();
  const docId = createHash("sha1").update(`${source}:${title}`).digest("hex").slice(0, 16);
  const chunks: Chunk[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + CHUNK_SIZE, text.length);
    if (end < text.length) end = findCut(text, start, end);

    const position = chunks.length;
    chunks.push({
      id: `${docId}-${position}`,
      docId,
      text: text.slice(start, end).trim(),
      source,
      title,
      section: sectionAt(text, start),
      position,
    });

    if (end >= text.length) break;

    // Step back for overlap, then move forward to the start of a word.
    let next = end - OVERLAP;
    const space = text.indexOf(" ", next);
    if (space !== -1 && space < end) next = space + 1;
    start = next;
  }

  return chunks;
}
