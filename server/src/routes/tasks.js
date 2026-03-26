import { Router } from 'express';
import { query } from '../config/database.js';
import { sendSSEHeaders, subscribeToTask } from '../orchestrator/StreamBroadcaster.js';

const router = Router();

// GET /api/tasks/:taskId - Get task detail + outputs
router.get('/:taskId', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM tasks WHERE id = $1', [req.params.taskId]);
    if (!rows[0]) return res.status(404).json({ error: 'Task not found' });

    const { rows: outputs } = await query(
      'SELECT * FROM agent_outputs WHERE task_id = $1 ORDER BY chunk_index',
      [req.params.taskId]
    );

    const fullText = outputs.filter(o => !o.is_final).map(o => o.content).join('');
    const finalOutput = outputs.find(o => o.is_final);

    res.json({
      ...rows[0],
      full_text: fullText,
      final_output: finalOutput?.structured || null,
      output_count: outputs.length,
    });
  } catch (err) { next(err); }
});

// GET /api/tasks/:taskId/outputs - Get all outputs
router.get('/:taskId/outputs', async (req, res, next) => {
  try {
    const finalOnly = req.query.final === 'true';
    const { rows } = await query(
      `SELECT * FROM agent_outputs WHERE task_id = $1 ${finalOnly ? 'AND is_final = true' : ''} ORDER BY chunk_index`,
      [req.params.taskId]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/tasks/:taskId/stream - SSE token stream for a task
router.get('/:taskId/stream', async (req, res) => {
  sendSSEHeaders(res);
  subscribeToTask(req.params.taskId, res);

  // Replay existing chunks for late-joining clients
  try {
    const { rows } = await query(
      'SELECT * FROM agent_outputs WHERE task_id = $1 ORDER BY chunk_index',
      [req.params.taskId]
    );
    for (const chunk of rows) {
      if (chunk.is_final) {
        res.write(`data: ${JSON.stringify({ type: 'final', structured: chunk.structured })}\n\n`);
      } else {
        res.write(`data: ${JSON.stringify({ type: 'text', content: chunk.content })}\n\n`);
      }
    }
    // If task already completed, close the stream
    const { rows: taskRows } = await query('SELECT status FROM tasks WHERE id = $1', [req.params.taskId]);
    if (taskRows[0]?.status === 'completed' || taskRows[0]?.status === 'failed') {
      res.write(`data: ${JSON.stringify({ type: 'done', status: taskRows[0].status })}\n\n`);
    }
  } catch (err) {
    console.error('Error replaying task stream:', err);
  }
});

export default router;
