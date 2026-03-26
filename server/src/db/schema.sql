-- Multi-Agent Workflow Automation Schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Workflows define the agent chain configuration
CREATE TABLE IF NOT EXISTS workflows (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  description   TEXT,
  agent_chain   JSONB NOT NULL DEFAULT '["researcher","writer","reviewer"]',
  config        JSONB DEFAULT '{}',
  status        VARCHAR(50) DEFAULT 'active',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Each execution of a workflow
CREATE TABLE IF NOT EXISTS workflow_runs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id   UUID REFERENCES workflows(id) ON DELETE CASCADE,
  trigger_type  VARCHAR(50) NOT NULL DEFAULT 'manual',
  input_data    JSONB NOT NULL DEFAULT '{}',
  status        VARCHAR(50) DEFAULT 'pending',
  started_at    TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  error_message TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Individual agent tasks within a run
CREATE TABLE IF NOT EXISTS tasks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id        UUID REFERENCES workflow_runs(id) ON DELETE CASCADE,
  workflow_id   UUID REFERENCES workflows(id),
  agent_type    VARCHAR(100) NOT NULL,
  sequence_num  INTEGER NOT NULL DEFAULT 0,
  status        VARCHAR(50) DEFAULT 'pending',
  input_data    JSONB,
  tokens_used   INTEGER DEFAULT 0,
  model_id      VARCHAR(100),
  error_message TEXT,
  started_at    TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Agent outputs (both streaming chunks and final structured output)
CREATE TABLE IF NOT EXISTS agent_outputs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id       UUID REFERENCES tasks(id) ON DELETE CASCADE,
  output_type   VARCHAR(50) NOT NULL DEFAULT 'text',
  content       TEXT NOT NULL DEFAULT '',
  structured    JSONB,
  is_final      BOOLEAN DEFAULT FALSE,
  chunk_index   INTEGER DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Scheduled workflow triggers
CREATE TABLE IF NOT EXISTS schedules (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id   UUID REFERENCES workflows(id) ON DELETE CASCADE,
  name          VARCHAR(255),
  cron_expr     VARCHAR(100) NOT NULL,
  input_data    JSONB NOT NULL DEFAULT '{}',
  enabled       BOOLEAN DEFAULT TRUE,
  last_run_at   TIMESTAMPTZ,
  next_run_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_runs_workflow_id ON workflow_runs(workflow_id);
CREATE INDEX IF NOT EXISTS idx_runs_status ON workflow_runs(status);
CREATE INDEX IF NOT EXISTS idx_runs_created_at ON workflow_runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_run_id ON tasks(run_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_outputs_task_id ON agent_outputs(task_id);
CREATE INDEX IF NOT EXISTS idx_outputs_final ON agent_outputs(task_id, is_final);
CREATE INDEX IF NOT EXISTS idx_schedules_next_run ON schedules(next_run_at) WHERE enabled = TRUE;

-- Seed demo workflow
INSERT INTO workflows (name, description, agent_chain, config)
VALUES (
  'Research & Report Generator',
  'Researches a topic, drafts a comprehensive report, then reviews and finalizes it.',
  '["researcher","writer","reviewer"]',
  '{"model": "claude-opus-4-6", "max_tokens": 4096}'
) ON CONFLICT DO NOTHING;
