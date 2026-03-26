import cron from 'node-cron';
import { query } from '../config/database.js';
import { workflowEngine } from './WorkflowEngine.js';

// Map of scheduleId -> cron task
const cronJobs = new Map();

export async function initScheduler() {
  // Load all enabled schedules from DB and register them
  const { rows } = await query(
    'SELECT * FROM schedules WHERE enabled = true'
  );
  for (const schedule of rows) {
    registerCronJob(schedule);
  }
  console.log(`Scheduler initialized with ${rows.length} active schedule(s)`);
}

export function registerCronJob(schedule) {
  if (cronJobs.has(schedule.id)) {
    cronJobs.get(schedule.id).stop();
  }

  if (!schedule.enabled) return;

  if (!cron.validate(schedule.cron_expr)) {
    console.warn(`Invalid cron expression for schedule ${schedule.id}: ${schedule.cron_expr}`);
    return;
  }

  const job = cron.schedule(schedule.cron_expr, async () => {
    try {
      console.log(`Running scheduled workflow: ${schedule.workflow_id} (schedule: ${schedule.id})`);
      const runId = await workflowEngine.trigger(
        schedule.workflow_id,
        schedule.input_data,
        'scheduled'
      );

      await query(
        `UPDATE schedules SET last_run_at = NOW() WHERE id = $1`,
        [schedule.id]
      );

      console.log(`Scheduled run started: ${runId}`);
    } catch (err) {
      console.error(`Scheduled run failed for schedule ${schedule.id}:`, err.message);
    }
  });

  cronJobs.set(schedule.id, job);
}

export function unregisterCronJob(scheduleId) {
  const job = cronJobs.get(scheduleId);
  if (job) {
    job.stop();
    cronJobs.delete(scheduleId);
  }
}

export function getActiveScheduleCount() {
  return cronJobs.size;
}
