import { Router } from 'express';
import { query } from '../config/database.js';
import { workflowEngine } from '../orchestrator/WorkflowEngine.js';

const router = Router();

// GET /api/workflows - List all workflows
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT w.*,
        COUNT(DISTINCT wr.id) AS total_runs,
        COUNT(DISTINCT wr.id) FILTER (WHERE wr.status = 'completed') AS completed_runs,
        COUNT(DISTINCT wr.id) FILTER (WHERE wr.status = 'failed') AS failed_runs,
        MAX(wr.created_at) AS last_run_at
       FROM workflows w
       LEFT JOIN workflow_runs wr ON wr.workflow_id = w.id
       WHERE w.status != 'archived'
       GROUP BY w.id
       ORDER BY w.created_at DESC`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// POST /api/workflows - Create workflow
router.post('/', async (req, res, next) => {
  try {
    const { name, description, agent_chain, config } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const { rows } = await query(
      `INSERT INTO workflows (name, description, agent_chain, config)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, description, JSON.stringify(agent_chain || ['researcher', 'writer', 'reviewer']), JSON.stringify(config || {})]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

// GET /api/workflows/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM workflows WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Workflow not found' });

    const { rows: runs } = await query(
      `SELECT * FROM workflow_runs WHERE workflow_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [req.params.id]
    );

    res.json({ ...rows[0], recent_runs: runs });
  } catch (err) { next(err); }
});

// PUT /api/workflows/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, description, agent_chain, config, status } = req.body;
    const { rows } = await query(
      `UPDATE workflows SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        agent_chain = COALESCE($3, agent_chain),
        config = COALESCE($4, config),
        status = COALESCE($5, status),
        updated_at = NOW()
       WHERE id = $6 RETURNING *`,
      [name, description,
        agent_chain ? JSON.stringify(agent_chain) : null,
        config ? JSON.stringify(config) : null,
        status, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Workflow not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// DELETE /api/workflows/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await query(`UPDATE workflows SET status = 'archived', updated_at = NOW() WHERE id = $1`, [req.params.id]);
    res.json({ success: true });
  } catch (err) { next(err); }
});

// POST /api/workflows/:id/trigger - Trigger a run
router.post('/:id/trigger', async (req, res, next) => {
  try {
    const { input_data } = req.body;
    if (!input_data || !input_data.topic) {
      return res.status(400).json({ error: 'input_data.topic is required' });
    }
    const runId = await workflowEngine.trigger(req.params.id, input_data, 'manual');
    res.status(201).json({ runId, message: 'Workflow run started' });
  } catch (err) { next(err); }
});

// GET /api/workflows/:id/runs
router.get('/:id/runs', async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = parseInt(req.query.offset) || 0;
    const { rows } = await query(
      `SELECT * FROM workflow_runs WHERE workflow_id = $1
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [req.params.id, limit, offset]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

export default router;
