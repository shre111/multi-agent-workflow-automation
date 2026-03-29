import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.response.use(
  (r) => r.data,
  (err) => {
    const msg = err.response?.data?.error || err.message || 'Unknown error';
    return Promise.reject(new Error(msg));
  }
);

// Workflows
export const workflowsApi = {
  list: () => api.get('/workflows'),
  get: (id) => api.get(`/workflows/${id}`),
  create: (data) => api.post('/workflows', data),
  update: (id, data) => api.put(`/workflows/${id}`, data),
  delete: (id) => api.delete(`/workflows/${id}`),
  trigger: (id, inputData) => api.post(`/workflows/${id}/trigger`, { input_data: inputData }),
  getRuns: (id, params) => api.get(`/workflows/${id}/runs`, { params }),
};

// Runs
export const runsApi = {
  list: (status) => api.get('/runs', { params: status ? { status } : {} }),
  get: (runId) => api.get(`/runs/${runId}`),
  getTasks: (runId) => api.get(`/runs/${runId}/tasks`),
  cancel: (runId) => api.delete(`/runs/${runId}`),
};

// Tasks
export const tasksApi = {
  get: (taskId) => api.get(`/tasks/${taskId}`),
  getOutputs: (taskId, finalOnly = false) =>
    api.get(`/tasks/${taskId}/outputs`, { params: { final: finalOnly } }),
};

// Schedules
export const schedulesApi = {
  list: () => api.get('/schedules'),
  create: (data) => api.post('/schedules', data),
  update: (id, data) => api.put(`/schedules/${id}`, data),
  toggle: (id) => api.patch(`/schedules/${id}/toggle`),
  delete: (id) => api.delete(`/schedules/${id}`),
};

// Stats
export const statsApi = {
  get: () => api.get('/stats'),
};
