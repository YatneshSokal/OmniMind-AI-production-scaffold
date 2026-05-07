import { prisma } from "../../infrastructure/db/prisma.js";
import { embedText } from "../../infrastructure/ai/openai-client.js";
import { searchVectors, upsertVector } from "../../infrastructure/memory/vector-store.js";

export async function remember(userId: string, content: string, metadata: Record<string, unknown> = {}) {
  const embedding = await embedText(content);
  const vectorRef = await upsertVector({ userId, content, embedding, metadata });
  return prisma.memoryItem.create({
    data: {
      userId,
      sourceType: String(metadata.sourceType ?? "manual"),
      content,
      metadata,
      vectorRef
    }
  });
}

export async function searchMemory(userId: string, query: string, limit = 5) {
  const embedding = await embedText(query);
  const matches = await searchVectors({ userId, embedding, limit });
  return matches.map((match) => ({
    id: match.id,
    content: match.content,
    metadata: match.metadata,
    score: match.score
  }));
}
