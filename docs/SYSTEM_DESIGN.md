# OmniMind AI System Design

## Service Boundaries

OmniMind is deployed as three primary runtime services:

1. `api`: Express REST API and WebSocket gateway.
2. `worker`: BullMQ workers for orchestration and specialized agents.
3. `web`: Next.js dashboard.

Shared types live in `packages/shared`.

## Workflow State Machine

```mermaid
stateDiagram-v2
  [*] --> created
  created --> planning
  planning --> queued
  queued --> running
  running --> synthesizing
  synthesizing --> completed
  running --> failed
  planning --> failed
  queued --> cancelled
  running --> cancelled
```

## Agent Selection Rules

- Image upload: Vision Agent, Memory Agent, optional Content Agent.
- Audio upload: Speech Agent, Memory Agent, optional Content Agent.
- Video upload: Video Agent, Speech Agent, Vision Agent, Memory Agent.
- Document upload: Research Agent, Memory Agent, Content Agent.
- Text prompt: Research Agent when requested, Content/SEO Agent when generation intent is detected.

## RAG Flow

1. Embed user prompt and extracted file text.
2. Query vector DB by user scope.
3. Filter results by relevance threshold and permissions.
4. Build a compact context pack.
5. Generate final answer with citations to memory/upload IDs.
6. Store final answer and optionally embed it as new memory.

## Streaming

Streaming is delivered over WebSockets. The API emits `assistant.token` events while the synthesis service receives streaming model chunks. REST endpoints return workflow IDs immediately so the UI never blocks on long-running jobs.

## Observability

- Structured JSON logs with `traceId`, `workflowId`, `taskId`, and `userId`.
- Health endpoints: `/health`, `/ready`.
- Queue metrics: depth, retries, failures, latency.
- Application metrics can be exposed to Prometheus through a future `/metrics` endpoint.

## Failure Handling

- BullMQ retries transient failures with exponential backoff.
- Permanent failures are stored in `agent_tasks.error`.
- Workflow synthesis can proceed with partial results if at least one useful task succeeds.
- All worker outputs are validated before persistence.

## Storage

Local development uses a mounted `storage/uploads` directory. Production should use S3-compatible object storage and signed URLs.
