# Architecture

- Next.js owns sessions and server-rendered app surfaces.
- FastAPI owns data APIs, mutations, admin triggers, and SSE fan-out.
- The worker owns LangGraph execution and writes results back to Postgres while emitting Redis events.
- Postgres stores relational data and pgvector-backed knowledge chunks.
