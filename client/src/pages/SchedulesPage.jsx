import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { schedulesApi, workflowsApi } from '../api/client.js';

function ScheduleForm({ onClose }) {
  const qc = useQueryClient();
  const { data: workflows = [] } = useQuery({ queryKey: ['workflows'], queryFn: workflowsApi.list });
  const [form, setForm] = useState({ workflow_id: '', name: '', cron_expr: '0 9 * * 1', topic: '' });

  const mutation = useMutation({
    mutationFn: () => schedulesApi.create({
      workflow_id: form.workflow_id,
      name: form.name,
      cron_expr: form.cron_expr,
      input_data: { topic: form.topic },
      enabled: true,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['schedules'] }); onClose(); },
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>New Schedule</h2>
        <form onSubmit={e => { e.preventDefault(); mutation.mutate(); }}>
          <div className="form-group">
            <label>Workflow *</label>
            <select value={form.workflow_id} onChange={e => setForm(f => ({ ...f, workflow_id: e.target.value }))} required>
              <option value="">Select a workflow...</option>
              {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Schedule Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Monday Morning Report" />
          </div>
          <div className="form-group">
            <label>Cron Expression *</label>
            <input value={form.cron_expr} onChange={e => setForm(f => ({ ...f, cron_expr: e.target.value }))} placeholder="0 9 * * 1" required />
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
              Format: minute hour day-of-month month day-of-week
              <br />Examples: "0 9 * * 1" = every Monday 9am | "0 */6 * * *" = every 6 hours
            </div>
          </div>
          <div className="form-group">
            <label>Default Topic *</label>
            <input value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} placeholder="Weekly industry news summary" required />
          </div>
          {mutation.isError && <div style={{ color: '#ef4444', fontSize: 13, marginBottom: 12 }}>{mutation.error.message}</div>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={mutation.isPending}>
              {mutation.isPending ? 'Creating...' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SchedulesPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const { data: schedules = [], isLoading } = useQuery({ queryKey: ['schedules'], queryFn: schedulesApi.list });

  const toggleMutation = useMutation({
    mutationFn: schedulesApi.toggle,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['schedules'] }),
  });
  const deleteMutation = useMutation({
    mutationFn: schedulesApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['schedules'] }),
  });

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Schedules</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>Automate workflow runs with cron schedules</p>
        </div>
        <button className="btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setShowCreate(true)}>
          + New Schedule
        </button>
      </div>

      {isLoading && <div style={{ color: '#64748b' }}>Loading...</div>}

      {schedules.length === 0 && !isLoading && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🕐</div>
          <p style={{ color: '#94a3b8', marginBottom: 16 }}>No schedules configured</p>
          <button className="btn-primary" onClick={() => setShowCreate(true)}>Create your first schedule</button>
        </div>
      )}

      {schedules.length > 0 && (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Workflow</th>
                <th>Name</th>
                <th>Cron</th>
                <th>Topic</th>
                <th>Last Run</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {schedules.map(s => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 500, fontSize: 14 }}>{s.workflow_name}</td>
                  <td style={{ color: '#94a3b8', fontSize: 13 }}>{s.name || '—'}</td>
                  <td><code style={{ fontSize: 12, background: '#1e293b', padding: '2px 8px', borderRadius: 4 }}>{s.cron_expr}</code></td>
                  <td style={{ fontSize: 13, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.input_data?.topic || '—'}
                  </td>
                  <td style={{ color: '#64748b', fontSize: 13 }}>
                    {s.last_run_at ? new Date(s.last_run_at).toLocaleString() : 'Never'}
                  </td>
                  <td>
                    <span style={{
                      fontSize: 12, padding: '2px 10px', borderRadius: 12,
                      background: s.enabled ? 'rgba(16,185,129,0.2)' : 'rgba(100,116,139,0.15)',
                      color: s.enabled ? '#10b981' : '#64748b',
                    }}>
                      {s.enabled ? 'Active' : 'Paused'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-secondary" onClick={() => toggleMutation.mutate(s.id)}
                        style={{ fontSize: 12, padding: '4px 10px' }}>
                        {s.enabled ? 'Pause' : 'Enable'}
                      </button>
                      <button className="btn-danger" onClick={() => {
                        if (confirm('Delete this schedule?')) deleteMutation.mutate(s.id);
                      }}
                        style={{ fontSize: 12, padding: '4px 10px' }}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && <ScheduleForm onClose={() => setShowCreate(false)} />}
    </div>
  );
}
