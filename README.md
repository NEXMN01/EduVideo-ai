# EduVideo AI

EduVideo AI helps educators turn a lesson idea into a structured video plan. This repository contains a Next.js + TypeScript frontend and a FastAPI + PostgreSQL backend, with an S3-compatible cloud-storage integration point for media assets.

## MVP features

- Create and manage lesson video projects.
- Draft a storyboard from a topic and audience (the included generator is a deterministic starter; connect an LLM provider for production generation).
- Edit scenes, narration, and visual direction.
- Track export jobs and request an upload URL for media storage.
- Responsive dashboard and local Docker development environment.

## Run locally

1. Copy `.env.example` to `.env` and set values as needed.
2. Start the stack: `docker compose up --build`.
3. Open the frontend at [http://localhost:3000](http://localhost:3000). The API docs are at [http://localhost:8000/docs](http://localhost:8000/docs).

The frontend can also be run with `cd frontend && npm install && npm run dev`; run the API separately with the commands in `backend/README.md`.

## Architecture

- `frontend/`: Next.js App Router, React, TypeScript, CSS.
- `backend/`: FastAPI, SQLAlchemy, PostgreSQL, optional S3-compatible object storage.
- `docker-compose.yml`: local frontend, API, and PostgreSQL services.

## Production notes

This is an MVP foundation, not a production-ready public service. Add authentication and authorization, rate limits, background workers for rendering, real AI-provider integration, migrations, observability, backups, and a deployment-specific secret-management strategy before exposing it to users. Never commit real secrets. Video rendering itself is not implemented yet; export jobs currently provide a lifecycle/API foundation.
