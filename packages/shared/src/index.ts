export const agentTypes = [
  "orchestrator",
  "vision",
  "speech",
  "video",
  "content",
  "research",
  "seo",
  "memory"
] as const;

export type AgentType = (typeof agentTypes)[number];

export type WorkflowStatus =
  | "created"
  | "planning"
  | "queued"
  | "running"
  | "synthesizing"
  | "completed"
  | "failed"
  | "cancelled";

export type TaskStatus = "queued" | "running" | "completed" | "failed" | "cancelled";

export type UploadKind = "image" | "audio" | "video" | "document" | "text";

export type Role = "admin" | "operator" | "user" | "viewer";

export type WorkflowInput = {
  prompt: string;
  uploadIds?: string[];
  targetOutputs?: string[];
};

export type AgentTaskPlan = {
  agentType: AgentType;
  objective: string;
  dependsOn?: AgentType[];
};

export type WorkflowPlan = {
  summary: string;
  tasks: AgentTaskPlan[];
};

export type AgentMessage = {
  traceId: string;
  workflowId: string;
  taskId: string;
  userId: string;
  agentType: AgentType;
  input: unknown;
  context: {
    retrievedMemoryIds: string[];
    uploadIds: string[];
  };
};

export type RealtimeEvent =
  | "workflow.created"
  | "workflow.planned"
  | "agent.started"
  | "agent.progress"
  | "agent.completed"
  | "agent.failed"
  | "workflow.completed"
  | "workflow.failed"
  | "assistant.token";
