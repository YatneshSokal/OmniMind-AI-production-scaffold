import type { Response } from "express";
import { z } from "zod";
import { createWorkflow } from "../../application/use-cases/create-workflow.js";
import { prisma } from "../../infrastructure/db/prisma.js";
import { notFound } from "../../lib/errors.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";

const workflowSchema = z.object({
  prompt: z.string().min(1),
  uploadIds: z.array(z.string().uuid()).optional(),
  targetOutputs: z.array(z.string()).optional()
});

export async function createWorkflowHandler(req: AuthenticatedRequest, res: Response) {
  const input = workflowSchema.parse(req.body);
  const workflow = await createWorkflow(req.user!.id, input);
  res.status(201).json({ workflow });
}

export async function listWorkflows(req: AuthenticatedRequest, res: Response) {
  const workflows = await prisma.workflow.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    include: { tasks: true, outputs: true }
  });
  res.json({ workflows });
}

export async function getWorkflow(req: AuthenticatedRequest, res: Response) {
  const workflow = await prisma.workflow.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
    include: { tasks: true, events: { orderBy: { createdAt: "asc" } }, outputs: true }
  });
  if (!workflow) throw notFound("Workflow");
  res.json({ workflow });
}

export async function cancelWorkflow(req: AuthenticatedRequest, res: Response) {
  const workflow = await prisma.workflow.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
  if (!workflow) throw notFound("Workflow");
  const updated = await prisma.workflow.update({ where: { id: workflow.id }, data: { status: "CANCELLED" } });
  res.json({ workflow: updated });
}
