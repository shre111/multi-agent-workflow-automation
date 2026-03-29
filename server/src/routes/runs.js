import { Router } from 'express';
import { query } from '../config/database.js';
import { sendSSEHeaders, subscribeToRun } from '../orchestrator/StreamBroadcaster.js';

const router = Router();

// GET /api/runs - List all runs across all workflows
router.get('/', async (req, res, next) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    const params = [];
    let where = '';
    if (status) {
      params.push(status);
      where = `WHERE wr.status = $1`;
    }
    params.push(parseInt(limit));
    params.push(parseInt(offset));
    const { rows } = await query(
      `SELECT wr.*, w.name AS workflow_name
       FROM workflow_runs wr
       JOIN workflows w ON w.id = wr.workflow_id
       ${where}
       ORDER BY wr.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/runs/:runId - Get run detail + tasks
router.get('/:runId', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT * FROM workflow_runs WHERE id = $1',
      [req.params.runId]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Run not found' });

    const { rows: tasks } = await query(
      `SELECT t.*,
        json_agg(ao ORDER BY ao.chunk_index) FILTER (WHERE ao.is_final = true) AS final_output
       FROM tasks t
       LEFT JOIN agent_outputs ao ON ao.task_id = t.id
       WHERE t.run_id = $1
       GROUP BY t.id
       ORDER BY t.sequence_num`,
      [req.params.runId]
    );

    res.json({ ...rows[0], tasks });
  } catch (err) { next(err); }
});

// GET /api/runs/:runId/tasks
router.get('/:runId/tasks', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT * FROM tasks WHERE run_id = $1 ORDER BY sequence_num',
      [req.params.runId]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/runs/:runId/stream - SSE stream for run events
router.get('/:runId/stream', (req, res) => {
  sendSSEHeaders(res);
  subscribeToRun(req.params.runId, res);
  // Send current run status immediately
  query('SELECT * FROM workflow_runs WHERE id = $1', [req.params.runId])
    .then(({ rows }) => {
      if (rows[0]) {
        res.write(`data: ${JSON.stringify({ type: 'run_status', run: rows[0] })}\n\n`);
      }
    })
    .catch(console.error);
});

// DELETE /api/runs/:runId - Cancel a run
router.delete('/:runId', async (req, res, next) => {
  try {
    await query(
      `UPDATE workflow_runs SET status = 'cancelled', completed_at = NOW() WHERE id = $1 AND status IN ('pending', 'running')`,
      [req.params.runId]
    );
    res.json({ success: true });
  } catch (err) { next(err); }
});

export default router;
