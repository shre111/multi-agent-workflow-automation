import { Router } from 'express';
import { query } from '../config/database.js';
import { registerCronJob, unregisterCronJob } from '../orchestrator/Scheduler.js';

const router = Router();

// GET /api/schedules
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT s.*, w.name AS workflow_name
       FROM schedules s
       JOIN workflows w ON w.id = s.workflow_id
       ORDER BY s.created_at DESC`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// POST /api/schedules
router.post('/', async (req, res, next) => {
  try {
    const { workflow_id, name, cron_expr, input_data, enabled } = req.body;
    if (!workflow_id || !cron_expr) {
      return res.status(400).json({ error: 'workflow_id and cron_expr are required' });
    }
    const { rows } = await query(
      `INSERT INTO schedules (workflow_id, name, cron_expr, input_data, enabled)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [workflow_id, name, cron_expr, JSON.stringify(input_data || {}), enabled !== false]
    );
    const schedule = rows[0];
    if (schedule.enabled) registerCronJob(schedule);
    res.status(201).json(schedule);
  } catch (err) { next(err); }
});

// PUT /api/schedules/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, cron_expr, input_data, enabled } = req.body;
    const { rows } = await query(
      `UPDATE schedules SET
        name = COALESCE($1, name),
        cron_expr = COALESCE($2, cron_expr),
        input_data = COALESCE($3, input_data),
        enabled = COALESCE($4, enabled),
        updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [name, cron_expr, input_data ? JSON.stringify(input_data) : null, enabled, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Schedule not found' });
    // Re-register the cron job
    unregisterCronJob(req.params.id);
    if (rows[0].enabled) registerCronJob(rows[0]);
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// PATCH /api/schedules/:id/toggle
router.patch('/:id/toggle', async (req, res, next) => {
  try {
    const { rows } = await query(
      `UPDATE schedules SET enabled = NOT enabled, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Schedule not found' });
    if (rows[0].enabled) {
      registerCronJob(rows[0]);
    } else {
      unregisterCronJob(req.params.id);
    }
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// DELETE /api/schedules/:id
router.delete('/:id', async (req, res, next) => {
  try {
    unregisterCronJob(req.params.id);
    await query('DELETE FROM schedules WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { next(err); }
});

export default router;
