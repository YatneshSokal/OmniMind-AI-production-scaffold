import type { AgentTaskPlan, AgentType, WorkflowInput, WorkflowPlan } from "@omnimind/shared";

export interface AgentResult {
  summary: string;
  data: Record<string, unknown>;
  memory?: string[];
}

export interface Agent {
  type: AgentType;
  run(input: unknown): Promise<AgentResult>;
}

export interface Planner {
  createPlan(input: WorkflowInput): Promise<WorkflowPlan>;
}

export function hasAgent(plan: WorkflowPlan, agentType: AgentType): boolean {
  return plan.tasks.some((task: AgentTaskPlan) => task.agentType === agentType);
}
