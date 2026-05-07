# OmniMind AI Deployment Guide

## Local Development

1. Copy `.env.example` to `.env`.
2. Set `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and optionally `OPENAI_API_KEY`.
3. Start dependencies:

```bash
docker compose up postgres redis chroma
```

4. Install packages and prepare the database:

```bash
npm install
npm run prisma:generate -w @omnimind/api
npm run prisma:migrate -w @omnimind/api
```

5. Run services:

```bash
npm run dev -w @omnimind/api
npm run worker -w @omnimind/api
npm run dev -w @omnimind/web
```

Dashboard: `http://localhost:3000`
API: `http://localhost:4000`

## Docker

```bash
cp .env.example .env
docker compose up --build
```

Run migrations before production traffic:

```bash
docker compose exec api npm run prisma:migrate -w @omnimind/api
```

## Production Checklist

- Use managed PostgreSQL with backups and PITR.
- Use Redis Cluster or managed Redis for BullMQ and WebSocket pub/sub.
- Replace local upload storage with S3-compatible object storage and signed URLs.
- Configure OpenAI API keys through a secret manager.
- Use TLS at the load balancer.
- Run at least two API replicas and independently scale workers by queue depth.
- Add malware scanning for uploads.
- Add Prometheus metrics and centralized log shipping.
- Configure queue dead-letter review and alerting.

## Scaling Workers

Scale agent workers independently by running the same worker image with environment filters in a later enhancement. The current scaffold starts all workers in one process for local simplicity.

Suggested production split:
- `worker-orchestrator`
- `worker-vision`
- `worker-speech`
- `worker-video`
- `worker-content`
- `worker-research`
- `worker-memory`
