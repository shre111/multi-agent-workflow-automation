import { query } from '../config/database.js';
import { createAgent } from '../agents/registry.js';
import { broadcastToRun, broadcastToTask } from './StreamBroadcaster.js';

/**
 * WorkflowEngine - Executes an agent chain for a workflow run.
 * Persists all state to PostgreSQL and broadcasts real-time events.
 */
export class WorkflowEngine {
  /**
   * Trigger a new workflow run.
   * @param {string} workflowId
   * @param {object} inputData - User-provided input
   * @param {string} triggerType - 'manual' | 'scheduled' | 'api'
   * @returns {Promise<string>} runId
   */
  async trigger(workflowId, inputData, triggerType = 'manual') {
    // Load workflow config
    const { rows } = await query(
      'SELECT * FROM workflows WHERE id = $1 AND status != $2',
      [workflowId, 'archived']
    );
    if (!rows[0]) throw new Error(`Workflow not found: ${workflowId}`);
    const workflow = rows[0];

    // Create the run record
    const { rows: runRows } = await query(
      `INSERT INTO workflow_runs (workflow_id, trigger_type, input_data, status)
       VALUES ($1, $2, $3, 'pending') RETURNING *`,
      [workflowId, triggerType, JSON.stringify(inputData)]
    );
    const run = runRows[0];

    // Start execution asynchronously (don't await)
    this._execute(workflow, run, inputData).catch(err => {
      console.error(`Run ${run.id} failed:`, err);
    });

    return run.id;
  }

  /**
   * Main execution loop - runs agent chain sequentially.
   */
  async _execute(workflow, run, inputData) {
    const runId = run.id;
    const agentChain = workflow.agent_chain || ['researcher', 'writer', 'reviewer'];
    const agentConfig = workflow.config || {};

    // Mark run as started
    await query(
      `UPDATE workflow_runs SET status = 'running', started_at = NOW() WHERE id = $1`,
      [runId]
    );
    broadcastToRun(runId, { type: 'run_started', runId, workflowId: workflow.id });

    let previousOutput = null;
    let allTasks = [];

    try {
      for (let i = 0; i < agentChain.length; i++) {
        const agentType = agentChain[i];

        // Create task record
        const taskInput = i === 0 ? inputData : previousOutput;
        const { rows: taskRows } = await query(
          `INSERT INTO tasks (run_id, workflow_id, agent_type, sequence_num, status, input_data)
           VALUES ($1, $2, $3, $4, 'pending', $5) RETURNING *`,
          [runId, workflow.id, agentType, i, JSON.stringify(taskInput)]
        );
        const task = taskRows[0];
        allTasks.push(task);

        broadcastToRun(runId, { type: 'task_created', runId, taskId: task.id, agentType, sequenceNum: i });

        // Execute the agent
        try {
          const finalOutput = await this._executeTask(task, agentType, taskInput, agentConfig);
          previousOutput = finalOutput;
        } catch (taskErr) {
          // Task failed - abort chain
          await query(
            `UPDATE workflow_runs SET status = 'failed', completed_at = NOW(), error_message = $1 WHERE id = $2`,
            [taskErr.message, runId]
          );
          broadcastToRun(runId, { type: 'run_failed', runId, error: taskErr.message });
          return;
        }
      }

      // All agents completed successfully
      await query(
        `UPDATE workflow_runs SET status = 'completed', completed_at = NOW() WHERE id = $1`,
        [runId]
      );
      broadcastToRun(runId, { type: 'run_completed', runId, finalOutput: previousOutput });

    } catch (err) {
      await query(
        `UPDATE workflow_runs SET status = 'failed', completed_at = NOW(), error_message = $1 WHERE id = $2`,
        [err.message, runId]
      );
      broadcastToRun(runId, { type: 'run_failed', runId, error: err.message });
    }
  }

  async _executeTask(task, agentType, input, agentConfig) {
    const taskId = task.id;

    // Mark task as running
    await query(
      `UPDATE tasks SET status = 'running', started_at = NOW() WHERE id = $1`,
      [taskId]
    );
    broadcastToRun(task.run_id, { type: 'task_started', taskId, agentType });

    const agent = createAgent(agentType, agentConfig);
    let chunkIndex = 0;
    let totalTokens = 0;
    let finalStructured = null;
    const streamChunks = [];

    try {
      for await (const chunk of agent.execute(input)) {
        if (chunk.type === 'text') {
          streamChunks.push(chunk.content);
          // Save streaming chunk
          await query(
            `INSERT INTO agent_outputs (task_id, output_type, content, is_final, chunk_index)
             VALUES ($1, 'stream', $2, false, $3)`,
            [taskId, chunk.content, chunkIndex++]
          );
          // Broadcast to SSE listeners for this task
          broadcastToTask(taskId, { type: 'text', content: chunk.content });

        } else if (chunk.type === 'tool_use' || chunk.type === 'tool_result' || chunk.type === 'status') {
          broadcastToTask(taskId, { type: 'status', content: chunk.content });

        } else if (chunk.type === 'final') {
          finalStructured = chunk.structured;
          // Save final structured output
          await query(
            `INSERT INTO agent_outputs (task_id, output_type, content, structured, is_final, chunk_index)
             VALUES ($1, 'final', $2, $3, true, $4)`,
            [taskId, chunk.content, JSON.stringify(finalStructured), chunkIndex]
          );
          broadcastToTask(taskId, { type: 'final', structured: finalStructured });
        }
      }

      // Mark task as completed
      await query(
        `UPDATE tasks SET status = 'completed', completed_at = NOW(), tokens_used = $1, model_id = $2 WHERE id = $3`,
        [totalTokens, agentConfig.model || 'claude-opus-4-6', taskId]
      );
      broadcastToRun(task.run_id, { type: 'task_completed', taskId, agentType });

      return { structured: finalStructured, agentType, taskId };

    } catch (err) {
      await query(
        `UPDATE tasks SET status = 'failed', completed_at = NOW(), error_message = $1 WHERE id = $2`,
        [err.message, taskId]
      );
      broadcastToRun(task.run_id, { type: 'task_failed', taskId, agentType, error: err.message });
      broadcastToTask(taskId, { type: 'error', content: err.message });
      throw err;
    }
  }
}

export const workflowEngine = new WorkflowEngine();
