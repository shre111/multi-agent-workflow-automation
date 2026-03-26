/**
 * StreamBroadcaster - Manages SSE connections for real-time updates.
 *
 * Two channels:
 * - Run channel: broadcast workflow run-level events to any listeners
 * - Task channel: broadcast per-task token streaming to SSE clients
 */

// Map of runId -> Set of SSE response objects
const runListeners = new Map();

// Map of taskId -> Set of SSE response objects
const taskListeners = new Map();

// WebSocket clients (global event bus)
let wsClients = new Set();

export function setWsClients(clients) {
  wsClients = clients;
}

export function subscribeToRun(runId, res) {
  if (!runListeners.has(runId)) runListeners.set(runId, new Set());
  runListeners.get(runId).add(res);

  res.on('close', () => {
    const listeners = runListeners.get(runId);
    if (listeners) {
      listeners.delete(res);
      if (listeners.size === 0) runListeners.delete(runId);
    }
  });
}

export function subscribeToTask(taskId, res) {
  if (!taskListeners.has(taskId)) taskListeners.set(taskId, new Set());
  taskListeners.get(taskId).add(res);

  res.on('close', () => {
    const listeners = taskListeners.get(taskId);
    if (listeners) {
      listeners.delete(res);
      if (listeners.size === 0) taskListeners.delete(taskId);
    }
  });
}

export function broadcastToRun(runId, event) {
  const data = JSON.stringify(event);

  // Broadcast to SSE run listeners
  const listeners = runListeners.get(runId);
  if (listeners) {
    for (const res of listeners) {
      try {
        res.write(`data: ${data}\n\n`);
      } catch {
        listeners.delete(res);
      }
    }
  }

  // Broadcast to all WebSocket clients (global event bus)
  for (const ws of wsClients) {
    if (ws.readyState === 1) { // OPEN
      try {
        ws.send(data);
      } catch {
        wsClients.delete(ws);
      }
    }
  }
}

export function broadcastToTask(taskId, event) {
  const data = JSON.stringify(event);
  const listeners = taskListeners.get(taskId);
  if (!listeners) return;

  for (const res of listeners) {
    try {
      res.write(`data: ${data}\n\n`);
    } catch {
      listeners.delete(res);
    }
  }
}

export function sendSSEHeaders(res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  // Keep-alive ping
  const pingInterval = setInterval(() => {
    try {
      res.write(':ping\n\n');
    } catch {
      clearInterval(pingInterval);
    }
  }, 30000);
  res.on('close', () => clearInterval(pingInterval));
}
