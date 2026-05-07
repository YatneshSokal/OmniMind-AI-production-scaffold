import { Worker } from "bullmq";
import type { AgentMessage, AgentType } from "@omnimind/shared";
import { prisma } from "../infrastructure/db/prisma.js";
import { redis } from "../infrastructure/queue/connection.js";
import { queueNames, queues } from "../infrastructure/queue/queues.js";
import { publishWorkflow } from "../infrastructure/realtime/socket.js";
import { logger } from "../lib/logger.js";
import { runAgent } from "./agents.js";
import { remember } from "../application/use-cases/memory.js";
import { synthesizeWorkflow } from "../application/use-cases/synthesize-workflow.js";

function createAgentWorker(agentType: AgentType, queueName: string) {
  return new Worker<AgentMessage>(
    queueName,
    async (job) => {
      const message = job.data;
      await publishWorkflow(message.workflowId, "agent.started", message);
      await prisma.agentTask.update({
        where: { id: message.taskId },
        data: { status: "RUNNING", startedAt: new Date() }
      });

      const result = await runAgent(agentType, message.input);
      for (const memory of result.memory ?? []) {
        await remember(message.userId, memory, { sourceType: "agent", workflowId: message.workflowId, agentType });
      }

      await prisma.agentTask.update({
        where: { id: message.taskId },
        data: { status: "COMPLETED", output: result, completedAt: new Date() }
      });
      await prisma.workflowEvent.create({
        data: { workflowId: message.workflowId, eventType: "agent.completed", payload: { agentType, result } }
      });
      await publishWorkflow(message.workflowId, "agent.completed", { workflowId: message.workflowId, agentType, result });
      return result;
    },
    { connection: redis, concurrency: 4 }
  );
}

const workers = [
  createAgentWorker("vision", queueNames.vision),
  createAgentWorker("speech", queueNames.speech),
  createAgentWorker("video", queueNames.video),
  createAgentWorker("content", queueNames.content),
  createAgentWorker("research", queueNames.research),
  createAgentWorker("seo", queueNames.seo),
  createAgentWorker("memory", queueNames.memory),
  new Worker<{ workflowId: string; userId: string }>(
    queueNames.workflowSynthesis,
    async (job) => {
      const pendingTasks = await prisma.agentTask.count({
        where: {
          workflowId: job.data.workflowId,
          status: { in: ["QUEUED", "RUNNING"] }
        }
      });
      if (pendingTasks > 0) {
        await queues.workflowSynthesis.add(`synthesis:${job.data.workflowId}`, job.data, { delay: 5000 });
        return { delayed: true, pendingTasks };
      }
      return synthesizeWorkflow(job.data.workflowId, job.data.userId);
    },
    { connection: redis, concurrency: 2 }
  )
];

for (const worker of workers) {
  worker.on("failed", async (job, error) => {
    logger.error({ jobId: job?.id, error }, "Worker job failed");
    const data = job?.data as Partial<AgentMessage> | undefined;
    if (data?.taskId) {
      await prisma.agentTask.update({ where: { id: data.taskId }, data: { status: "FAILED", error: error.message } });
      await publishWorkflow(data.workflowId!, "agent.failed", { taskId: data.taskId, error: error.message });
    }
  });
}

logger.info("OmniMind workers started");
