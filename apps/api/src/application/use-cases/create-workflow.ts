import { randomUUID } from "node:crypto";
import type { AgentTaskPlan, AgentType, UploadKind, WorkflowInput, WorkflowPlan } from "@omnimind/shared";
import { prisma } from "../../infrastructure/db/prisma.js";
import { queues } from "../../infrastructure/queue/queues.js";
import { emitWorkflow } from "../../infrastructure/realtime/socket.js";

const modalityAgents: Record<UploadKind, AgentType[]> = {
  image: ["vision", "memory"],
  audio: ["speech", "memory"],
  video: ["video", "speech", "vision", "memory"],
  document: ["research", "memory"],
  text: ["content", "memory"]
};

function inferOutputAgents(prompt: string, targetOutputs: string[] = []): AgentType[] {
  const text = `${prompt} ${targetOutputs.join(" ")}`.toLowerCase();
  const agents: AgentType[] = [];
  if (/(blog|tweet|linkedin|youtube|script|post|copy)/.test(text)) agents.push("content");
  if (/(seo|keyword|rank|meta description|slug)/.test(text)) agents.push("seo");
  if (/(research|sources|latest|analyze web|market)/.test(text)) agents.push("research");
  return agents;
}

export async function createWorkflow(userId: string, input: WorkflowInput) {
  const uploads = input.uploadIds?.length
    ? await prisma.upload.findMany({ where: { id: { in: input.uploadIds }, userId } })
    : [];

  const agentSet = new Set<AgentType>(["memory"]);
  for (const upload of uploads) {
    for (const agent of modalityAgents[upload.kind.toLowerCase() as UploadKind] ?? []) agentSet.add(agent);
  }
  for (const agent of inferOutputAgents(input.prompt, input.targetOutputs)) agentSet.add(agent);
  if (agentSet.size === 1) agentSet.add("content");

  const tasks: AgentTaskPlan[] = [...agentSet].map((agentType) => ({
    agentType,
    objective: `Run ${agentType} analysis for the workflow input.`
  }));

  const plan: WorkflowPlan = {
    summary: "Autonomous multimodal workflow plan",
    tasks
  };

  const workflow = await prisma.workflow.create({
    data: {
      userId,
      title: input.prompt.slice(0, 80) || "Untitled workflow",
      status: "QUEUED",
      input,
      plan,
      tasks: {
        create: tasks.map((task) => ({
          agentType: task.agentType.toUpperCase() as Uppercase<AgentType>,
          status: "QUEUED",
          input: { prompt: input.prompt, uploadIds: input.uploadIds ?? [], objective: task.objective }
        }))
      },
      events: {
        create: [
          { eventType: "workflow.created", payload: input },
          { eventType: "workflow.planned", payload: plan }
        ]
      }
    },
    include: { tasks: true }
  });

  emitWorkflow(workflow.id, "workflow.planned", { workflowId: workflow.id, plan });

  for (const task of workflow.tasks) {
    const agentType = task.agentType.toLowerCase() as AgentType;
    const queue = queues[agentType as keyof typeof queues];
    if (!queue) continue;
    await queue.add(`${agentType}:${workflow.id}`, {
      traceId: randomUUID(),
      workflowId: workflow.id,
      taskId: task.id,
      userId,
      agentType,
      input: task.input,
      context: { retrievedMemoryIds: [], uploadIds: input.uploadIds ?? [] }
    });
  }

  await queues.workflowSynthesis.add(`synthesis:${workflow.id}`, { workflowId: workflow.id, userId }, { delay: 5000 });
  return workflow;
}
