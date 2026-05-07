import { prisma } from "../../infrastructure/db/prisma.js";
import { generateText } from "../../infrastructure/ai/openai-client.js";
import { publishWorkflow } from "../../infrastructure/realtime/socket.js";
import { remember, searchMemory } from "./memory.js";

export async function synthesizeWorkflow(workflowId: string, userId: string) {
  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    include: { tasks: true }
  });
  if (!workflow) return;

  await prisma.workflow.update({ where: { id: workflowId }, data: { status: "SYNTHESIZING" } });
  const input = workflow.input as { prompt?: string };
  const memories = await searchMemory(userId, input.prompt ?? "", 5);
  const taskContext = workflow.tasks
    .filter((task) => task.output)
    .map((task) => `${task.agentType}: ${JSON.stringify(task.output)}`)
    .join("\n");

  const memoryContext = memories.map((memory) => `Memory(${memory.score.toFixed(2)}): ${memory.content}`).join("\n");
  const content = await generateText(
    "You are OmniMind AI, a concise multimodal orchestrator. Combine agent outputs and retrieved memory into a final useful response.",
    `User prompt: ${input.prompt ?? ""}\n\nAgent outputs:\n${taskContext}\n\nRetrieved memory:\n${memoryContext}`
  );

  await prisma.generatedOutput.create({
    data: { workflowId, outputType: "final", content, metadata: { memoryIds: memories.map((memory) => memory.id) } }
  });
  await remember(userId, content, { sourceType: "workflow_output", workflowId });
  await prisma.workflow.update({ where: { id: workflowId }, data: { status: "COMPLETED" } });
  await publishWorkflow(workflowId, "workflow.completed", { workflowId, content });
}
