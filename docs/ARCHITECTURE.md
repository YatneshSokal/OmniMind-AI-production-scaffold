# OmniMind AI Architecture

OmniMind AI is a multimodal autonomous agent platform built around an event-driven orchestrator, specialized agents, persistent semantic memory, and real-time workflow visibility.

## 1. High-Level Architecture

```mermaid
flowchart LR
  User["User / Dashboard"] --> Web["Next.js Dashboard"]
  Web --> API["Express API Gateway"]
  Web <--> WS["WebSocket Gateway"]
  API --> Auth["JWT + RBAC"]
  API --> Uploads["Upload Service"]
  API --> Orchestrator["Agent Orchestrator"]
  API --> Memory["Memory Service"]
  Orchestrator --> BullMQ["BullMQ Queues"]
  BullMQ --> Vision["Vision Agent Worker"]
  BullMQ --> Speech["Speech Agent Worker"]
  BullMQ --> Video["Video Agent Worker"]
  BullMQ --> Content["Content Agent Worker"]
  BullMQ --> Research["Research Agent Worker"]
  BullMQ --> SEO["SEO Agent Worker"]
  BullMQ --> MemoryAgent["Memory Agent Worker"]
  Vision --> OpenAI["OpenAI Vision / OCR"]
  Speech --> Whisper["Whisper / Speech APIs"]
  Video --> FrameStore["Frame Extraction + Transcript"]
  Content --> LLM["OpenAI Text Models"]
  Research --> Search["Search Providers"]
  SEO --> LLM
  MemoryAgent --> VectorDB["ChromaDB / Pinecone"]
  Memory --> VectorDB
  API --> DB["PostgreSQL"]
  API --> Redis["Redis Cache"]
  BullMQ --> Redis
  Workers["All Workers"] --> DB
  Workers --> WS
```

## 2. Runtime Components

### Frontend Dashboard
- Next.js App Router with Tailwind CSS.
- Authenticated dashboard with chat, uploads, workflow graph, agent activity logs, memory viewer, and generated outputs.
- Uses REST for command/query traffic and WebSockets for workflow progress, agent logs, and streaming assistant output.

### API Gateway
- Express service exposing authentication, upload, workflow, chat, memory, and output APIs.
- Validates requests, applies RBAC, creates workflow records, emits jobs to BullMQ, and streams state through Socket.IO.
- Keeps domain logic in application services rather than route handlers.

### Agent Orchestrator
- Converts user input into a workflow plan.
- Selects agents based on modalities and target output.
- Dispatches jobs to queues.
- Tracks execution state and combines agent outputs into a final response.
- Stores final artifacts and memory entries.

### Specialized Agents
- Vision Agent: OCR, captioning, image understanding, UI/screenshot analysis.
- Speech Agent: transcription, speaker diarization placeholder, audio summary.
- Video Agent: frame extraction, transcript generation, scene analysis, highlight detection.
- Content Agent: blogs, tweets, LinkedIn posts, YouTube scripts.
- Research Agent: search, source extraction, synthesis.
- SEO Agent: keyword optimization, metadata, content improvements.
- Memory Agent: embedding, persistence, semantic retrieval.

### Memory/RAG Layer
- Long-term memory uses vector embeddings plus relational metadata.
- Retrieval-Augmented Generation loads relevant memories and documents before final synthesis.
- Memory records are scoped by tenant/user/workspace to prevent leakage.

### Event and Queue Layer
- Redis backs BullMQ and cache.
- Each agent type has a dedicated queue.
- Jobs are idempotent and include `workflowId`, `tenantId`, `userId`, `agentType`, and `traceId`.
- Workflow events are written to PostgreSQL and broadcast through WebSockets.

## 3. Low-Level Design

### Request Flow
1. User submits a prompt and optional files.
2. API authenticates JWT and stores upload metadata.
3. Orchestrator creates a workflow and task plan.
4. Agent jobs are enqueued.
5. Workers process jobs asynchronously and emit progress events.
6. Orchestrator combines results and runs final RAG synthesis.
7. Outputs, logs, and memory records are persisted.
8. Dashboard receives real-time updates through WebSockets.

### Clean Architecture Layers
- `domain`: entities, enums, interfaces, domain errors.
- `application`: use cases such as `CreateWorkflow`, `RunAgentTask`, `SearchMemory`.
- `infrastructure`: database repositories, queues, Redis, OpenAI clients, vector DB clients.
- `presentation`: Express routes, controllers, middleware, WebSocket gateway.

## 4. Data Model

Primary database: PostgreSQL.

```mermaid
erDiagram
  users ||--o{ workflows : owns
  users ||--o{ uploads : owns
  workflows ||--o{ agent_tasks : contains
  workflows ||--o{ workflow_events : emits
  workflows ||--o{ generated_outputs : produces
  users ||--o{ memory_items : owns

  users {
    uuid id PK
    text email
    text password_hash
    text role
    timestamptz created_at
  }

  workflows {
    uuid id PK
    uuid user_id FK
    text title
    text status
    jsonb input
    jsonb plan
    timestamptz created_at
    timestamptz updated_at
  }

  agent_tasks {
    uuid id PK
    uuid workflow_id FK
    text agent_type
    text status
    jsonb input
    jsonb output
    text error
    timestamptz started_at
    timestamptz completed_at
  }

  workflow_events {
    uuid id PK
    uuid workflow_id FK
    text event_type
    jsonb payload
    timestamptz created_at
  }

  uploads {
    uuid id PK
    uuid user_id FK
    text kind
    text original_name
    text mime_type
    text storage_url
    bigint size_bytes
    timestamptz created_at
  }

  memory_items {
    uuid id PK
    uuid user_id FK
    text source_type
    text content
    jsonb metadata
    text vector_ref
    timestamptz created_at
  }

  generated_outputs {
    uuid id PK
    uuid workflow_id FK
    text output_type
    text content
    jsonb metadata
    timestamptz created_at
  }
```

## 5. API Design

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Uploads
- `POST /api/uploads`
- `GET /api/uploads`
- `GET /api/uploads/:id`

### Workflows
- `POST /api/workflows`
- `GET /api/workflows`
- `GET /api/workflows/:id`
- `POST /api/workflows/:id/cancel`

### Chat and Generation
- `POST /api/chat`
- `GET /api/outputs`
- `GET /api/outputs/:id`

### Memory
- `POST /api/memory`
- `GET /api/memory`
- `POST /api/memory/search`

## 6. WebSocket Architecture

Socket namespace: `/omnimind`.

Client joins:
- `user:{userId}` for account-level notifications.
- `workflow:{workflowId}` for workflow-specific streams.

Events:
- `workflow.created`
- `workflow.planned`
- `agent.started`
- `agent.progress`
- `agent.completed`
- `agent.failed`
- `workflow.completed`
- `workflow.failed`
- `assistant.token`

## 7. Queue Workflow

Queues:
- `workflow.plan`
- `agent.vision`
- `agent.speech`
- `agent.video`
- `agent.content`
- `agent.research`
- `agent.seo`
- `agent.memory`
- `workflow.synthesis`

BullMQ workers are horizontally scalable. Workers use `traceId` and `jobId` for idempotency and observability.

## 8. Agent Communication

Agents communicate through durable events and shared workflow state instead of direct synchronous calls.

Message envelope:

```ts
type AgentMessage = {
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
```

## 9. Scaling Strategy

- Scale API pods independently from worker pods.
- Scale specific agent workers based on queue depth.
- Use Redis Cluster for queue and cache throughput.
- Use object storage for large files and avoid sending binaries through queues.
- Shard vector collections by tenant or workspace once needed.
- Keep WebSocket gateway stateless with Redis pub/sub adapter.
- Use Postgres read replicas for dashboard-heavy reads.

## 10. Security Considerations

- JWT access tokens with short expiration and refresh token rotation.
- RBAC roles: `admin`, `operator`, `user`, `viewer`.
- File upload allowlists, size limits, malware scanning hook, and signed object URLs.
- Tenant/user scoping on all database and vector queries.
- Prompt-injection resistant RAG: source isolation, tool allowlists, structured output validation.
- Secrets only via environment variables or secret manager.
- Audit logs for auth, workflow creation, memory access, and admin actions.
- Rate limiting and queue-level backpressure.
