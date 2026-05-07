# OmniMind AI

Production-oriented multimodal autonomous AI agent platform.

## What Is Included

- Architecture and system design docs.
- Express API with JWT auth, RBAC-ready middleware, workflow APIs, upload APIs, memory APIs, and WebSocket gateway.
- BullMQ worker service with specialized agent queues.
- OpenAI integration with local fallback behavior for development.
- Prisma PostgreSQL schema.
- Redis-backed queue and cache foundation.
- Next.js dashboard with chat, workflow board, activity log, memory viewer, and generated output view.
- Docker Compose for PostgreSQL, Redis, Chroma, API, worker, and web.

## Repository Layout

```text
apps/
  api/      Express API, workers, Prisma, infrastructure adapters
  web/      Next.js dashboard
packages/
  shared/   Shared TypeScript contracts
docs/
  ARCHITECTURE.md
  SYSTEM_DESIGN.md
  DEPLOYMENT.md
```

## Start Here

Read `docs/ARCHITECTURE.md`, then follow `docs/DEPLOYMENT.md`.
