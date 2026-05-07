import { randomUUID } from "node:crypto";

type VectorRecord = {
  id: string;
  userId: string;
  content: string;
  embedding: number[];
  metadata: Record<string, unknown>;
};

const inMemoryVectors: VectorRecord[] = [];

function cosine(a: number[], b: number[]) {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let index = 0; index < length; index += 1) {
    dot += a[index] * b[index];
    normA += a[index] * a[index];
    normB += b[index] * b[index];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
}

export async function upsertVector(input: {
  userId: string;
  content: string;
  embedding: number[];
  metadata: Record<string, unknown>;
}) {
  const id = randomUUID();
  inMemoryVectors.push({ id, ...input });
  return id;
}

export async function searchVectors(input: { userId: string; embedding: number[]; limit?: number }) {
  return inMemoryVectors
    .filter((record) => record.userId === input.userId)
    .map((record) => ({ ...record, score: cosine(record.embedding, input.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, input.limit ?? 5);
}
