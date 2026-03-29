# Money Mentor

AI-powered personal finance companion (FastAPI + React + Postgres + LangGraph). Built with an India-focused hackathon problem statement in mind: FIRE planning, 6-dimension money health, life-event advice, tax comparison (illustrative), couples hints, and MF portfolio X-Ray (demo parse — see below).

## Features (honest scope)

- **Full:** Sign up / login, financial profile, async multi-agent analysis, dashboard + split AI mentor, purchase decision helper.
- **Illustrative / demo:** Indian old vs new regime tax math (not legal filing advice); MF X-Ray uses upload metadata / demo reconstruction — not full CAMS/KFin PDF parsing in this repo.

## Prerequisites

- **Docker** (for Postgres) or your own PostgreSQL
- **Python 3.11+** and **Node 18+**
- LLM: OpenAI and/or Gemini and/or OpenRouter and/or local **Ollama** (see `.env.example`)

## Quick start

### 1. Database

```bash
cd backend
docker compose up -d
```

Default DB: `postgres` / `1234`, database `finmentor` (see `docker-compose.yml`).

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # edit .env — add keys
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API docs: <http://localhost:8000/docs>

### 3. Frontend

```bash
cd frontend
npm install
npm run dev -- --host --port 3000
```

App: <http://localhost:3000>

### One script (from repo root)

```bash
chmod +x start.sh
./start.sh
```

## Environment

Copy `backend/.env.example` → `backend/.env`. Required for full AI flows: at least one working LLM provider (e.g. `OPENAI_API_KEY` or Ollama).

## Project layout

- `backend/` — FastAPI, SQLAlchemy models, LangGraph agents, `/api/ps/*` hackathon modules
- `frontend/` — Vite + React + Tailwind
- `backend/docker-compose.yml` — local Postgres

## License

Add a license if you open-source (e.g. MIT).
