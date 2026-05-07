import type { Response } from "express";
import { z } from "zod";
import { remember, searchMemory } from "../../application/use-cases/memory.js";
import { prisma } from "../../infrastructure/db/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";

const createMemorySchema = z.object({
  content: z.string().min(1),
  metadata: z.record(z.unknown()).optional()
});

const searchMemorySchema = z.object({
  query: z.string().min(1),
  limit: z.number().int().min(1).max(20).optional()
});

export async function createMemory(req: AuthenticatedRequest, res: Response) {
  const body = createMemorySchema.parse(req.body);
  const memory = await remember(req.user!.id, body.content, body.metadata ?? {});
  res.status(201).json({ memory });
}

export async function listMemory(req: AuthenticatedRequest, res: Response) {
  const memory = await prisma.memoryItem.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    take: 100
  });
  res.json({ memory });
}

export async function searchMemoryHandler(req: AuthenticatedRequest, res: Response) {
  const body = searchMemorySchema.parse(req.body);
  const results = await searchMemory(req.user!.id, body.query, body.limit);
  res.json({ results });
}
