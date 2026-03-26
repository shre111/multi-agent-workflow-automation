import { create } from 'zustand';

export const useWorkflowStore = create((set, get) => ({
  // Live run states: { [runId]: { status, tasks: {[taskId]: taskState} } }
  runStates: {},
  // WebSocket connection
  ws: null,
  wsConnected: false,

  updateRunState: (runId, update) =>
    set((state) => ({
      runStates: {
        ...state.runStates,
        [runId]: { ...(state.runStates[runId] || {}), ...update },
      },
    })),

  updateTaskState: (runId, taskId, update) =>
    set((state) => {
      const run = state.runStates[runId] || {};
      return {
        runStates: {
          ...state.runStates,
          [runId]: {
            ...run,
            tasks: {
              ...(run.tasks || {}),
              [taskId]: { ...(run.tasks?.[taskId] || {}), ...update },
            },
          },
        },
      };
    }),

  connectWebSocket: () => {
    const { ws } = get();
    if (ws) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);

    socket.onopen = () => set({ wsConnected: true });
    socket.onclose = () => {
      set({ ws: null, wsConnected: false });
      // Reconnect after 3s
      setTimeout(() => get().connectWebSocket(), 3000);
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        const { updateRunState, updateTaskState } = get();

        switch (msg.type) {
          case 'run_started':
            updateRunState(msg.runId, { status: 'running', startedAt: Date.now() });
            break;
          case 'run_completed':
            updateRunState(msg.runId, { status: 'completed' });
            break;
          case 'run_failed':
            updateRunState(msg.runId, { status: 'failed', error: msg.error });
            break;
          case 'task_created':
            updateTaskState(msg.runId, msg.taskId, {
              status: 'pending', agentType: msg.agentType, sequenceNum: msg.sequenceNum,
            });
            break;
          case 'task_started':
            updateTaskState(msg.runId, msg.taskId, { status: 'running', startedAt: Date.now() });
            break;
          case 'task_completed':
            updateTaskState(msg.runId, msg.taskId, { status: 'completed' });
            break;
          case 'task_failed':
            updateTaskState(msg.runId, msg.taskId, { status: 'failed', error: msg.error });
            break;
        }
      } catch {
        // ignore parse errors
      }
    };

    set({ ws: socket });
  },

  disconnectWebSocket: () => {
    const { ws } = get();
    if (ws) ws.close();
    set({ ws: null, wsConnected: false });
  },
}));
