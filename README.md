# Mini RAG

Add text or a .txt/.md file, ask a question, and get an answer with inline citations.

- Live URL: https://mini-rag-ashy.vercel.app
- Resume: https://drive.google.com/file/d/1nq_sJJCK2F5ZP92g2lmFOe9HMIMCInrX/view?usp=sharing

## Architecture

```mermaid
flowchart LR
  A[Paste or upload] --> B[Chunk] --> C[Gemini embeddings] --> D[(Pinecone)]
  Q[Question] --> E[Gemini query embedding] --> D
  D -->|top 20| F[MMR: 10] --> G[Cohere rerank: 5] --> H[Groq LLM] --> I[Answer with citations]
```

## Index config
| Setting | Value |
|---|---|
| Vector DB | Pinecone (on-demand, AWS us-east-1) |
| Index | `mini-rag` |
| Vector field | `embedding`, dense, 768 dimensions, cosine |
| Metadata | `doc_id`, `source`, `title`, `section`, `position`, `chunk_text` |
| Upsert | `doc_id` = hash of source and title; old chunks are deleted, then new ones written in batches of 50 |

## Pipeline settings
| Step | Setting |
|---|---|
| Chunking | 4000 characters (about 1000 tokens), 480 overlap (12%), cut at paragraph or sentence |
| Embeddings | `gemini-embedding-2`, 768 dimensions |
| Retriever | top 20 by cosine, then MMR (lambda 0.7, word-overlap redundancy) to 10 |
| Reranker | Cohere `rerank-v4.0-fast`, top 5, minimum score 0.15 |
| LLM | Groq `openai/gpt-oss-120b` |

## Quick start
1. Copy `.env.example` to `.env.local` and add your keys.
2. `npm install`
3. `npm run dev`, then open http://localhost:3000

## Evaluation
See [eval/gold-set.md](eval/gold-set.md).

## Remarks
- Free tiers limit requests (the Cohere trial key is for non-commercial use and is rate limited).
- Token counts for chunking are estimated from characters. Cost figures use assumed list prices.
- There is no login or rate limit, and all visitors share one index. Do not add private data.
- Only .txt and .md files are supported.
- Next steps: PDF support, per-user namespaces, streaming answers, a larger evaluation set.

Built with help from an AI assistant (Claude).
