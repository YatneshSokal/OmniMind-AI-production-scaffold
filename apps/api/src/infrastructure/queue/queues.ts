import { Queue } from "bullmq";
import { redis } from "./connection.js";

export const queueNames = {
  workflowPlan: "workflow.plan",
  workflowSynthesis: "workflow.synthesis",
  vision: "agent.vision",
  speech: "agent.speech",
  video: "agent.video",
  content: "agent.content",
  research: "agent.research",
  seo: "agent.seo",
  memory: "agent.memory"
} as const;

export const queues = Object.fromEntries(
  Object.entries(queueNames).map(([key, name]) => [
    key,
    new Queue(name, {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 1000 },
        removeOnComplete: 1000,
        removeOnFail: 5000
      }
    })
  ])
) as Record<keyof typeof queueNames, Queue>;
