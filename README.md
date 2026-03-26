# Multi-Agent Workflow Automation

An autonomous multi-agent orchestration system using Claude API to automate complex multi-step workflows — from data research to structured report generation.

## Architecture

```
User Input (topic)
      ↓
┌─────────────────────────────────────┐
│  Researcher Agent (Claude Opus 4.6) │  → Researches topic, extracts key findings
└──────────────────┬──────────────────┘
                   ↓
┌─────────────────────────────────────┐
│  Writer Agent    (Claude Opus 4.6)  │  → Drafts structured markdown document
└──────────────────┬──────────────────┘
                   ↓
┌─────────────────────────────────────┐
│  Reviewer Agent  (Claude Opus 4.6)  │  → Reviews, scores, and refines final doc
└──────────────────┬──────────────────┘
                   ↓
         Final Document + Review
```

## Tech Stack

- **AI**: Claude API (Anthropic) — `claude-opus-4-6` with adaptive thinking
- **Backend**: Node.js + Express, WebSocket (ws), SSE for streaming
- **Database**: PostgreSQL
- **Frontend**: React + Vite, React Query, Zustand, React Router

## Setup

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Anthropic API key

### 1. Configure Environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:
```env
ANTHROPIC_API_KEY=sk-ant-...
DATABASE_URL=postgresql://user:password@localhost:5432/multiagent
PORT=3001
CLIENT_URL=http://localhost:5173
```

### 2. Install Dependencies

```bash
# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### 3. Create Database

```bash
createdb multiagent
```
The schema is auto-applied on server start via `src/db/schema.sql`.

### 4. Run Development Servers

Terminal 1 (backend):
```bash
cd server && npm run dev
```

Terminal 2 (frontend):
```bash
cd client && npm run dev
```

Open: http://localhost:5173

## Features

### Workflows
- Create multi-agent pipelines with configurable agent chains
- Trigger runs manually with a topic/query
- View run history and agent outputs

### Real-time Dashboard
- Live token streaming as agents generate output
- WebSocket-powered status updates (no polling)
- Agent pipeline visualization (Researcher → Writer → Reviewer)

### Schedules
- Cron-based scheduling for automated workflow triggers
- Enable/disable schedules without restart

### Agent Outputs
- Researcher: structured findings + outline suggestion
- Writer: full markdown document draft
- Reviewer: scored feedback + revised final document

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/workflows` | List workflows |
| POST | `/api/workflows` | Create workflow |
| POST | `/api/workflows/:id/trigger` | Trigger a run |
| GET | `/api/runs/:runId` | Get run + tasks |
| GET | `/api/runs/:runId/stream` | SSE run events |
| GET | `/api/tasks/:taskId/stream` | SSE token stream |
| GET | `/api/schedules` | List schedules |
| POST | `/api/schedules` | Create schedule |
| GET | `/api/stats` | Dashboard stats |
| WS | `/ws` | Global event bus |

## Project Structure

```
├── server/
│   └── src/
│       ├── agents/          # ResearcherAgent, WriterAgent, ReviewerAgent
│       ├── orchestrator/    # WorkflowEngine, StreamBroadcaster, Scheduler
│       ├── routes/          # Express API routes
│       ├── config/          # Database connection
│       └── db/schema.sql    # PostgreSQL schema
└── client/
    └── src/
        ├── pages/           # Dashboard, Workflows, Runs, Schedules
        ├── components/      # TaskChain, StreamViewer, Forms
        ├── hooks/           # useTaskStream (SSE)
        └── store/           # Zustand real-time state
```
