import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { workflowsApi } from '../api/client.js';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { TriggerModal } from '../components/workflows/TriggerModal.jsx';
import { useState } from 'react';

function timeAgo(d) {
  if (!d) return '—';
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

export function WorkflowDetailPage() {
  const { workflowId } = useParams();
  const [triggerOpen, setTriggerOpen] = useState(false);

  const { data: workflow, isLoading } = useQuery({
    queryKey: ['workflow', workflowId],
    queryFn: () => workflowsApi.get(workflowId),
  });

  if (isLoading) return <div style={{ padding: 32, color: '#64748b' }}>Loading...</div>;
  if (!workflow) return <div style={{ padding: 32, color: '#ef4444' }}>Not found</div>;

  return (
    <div style={{ padding: 32, maxWidth: 1000 }}>
      <div style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>
        <Link to="/workflows" style={{ color: '#64748b' }}>Workflows</Link>
        {' / '}
        <span style={{ color: '#f1f5f9' }}>{workflow.name}</span>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>{workflow.name}</h1>
          <StatusBadge status={workflow.status} />
        </div>
        {workflow.description && (
          <p style={{ color: '#94a3b8', fontSize: 14, marginBottom: 16 }}>{workflow.description}</p>
        )}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          {(workflow.agent_chain || []).map((a, i) => (
            <span key={i} style={{
              fontSize: 13, padding: '4px 14px', borderRadius: 20,
              background: '#1e293b', color: '#94a3b8', border: '1px solid #334155',
            }}>
              {a}
            </span>
          ))}
        </div>
        <button className="btn-primary" onClick={() => setTriggerOpen(true)}>
          ▶ Run Now
        </button>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Run History</h2>
        {(!workflow.recent_runs || workflow.recent_runs.length === 0) ? (
          <p style={{ color: '#64748b', fontSize: 14 }}>No runs yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Trigger</th>
                <th>Topic</th>
                <th>Started</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {workflow.recent_runs.map(run => (
                <tr key={run.id}>
                  <td><StatusBadge status={run.status} /></td>
                  <td style={{ color: '#64748b', fontSize: 13 }}>{run.trigger_type}</td>
                  <td style={{ fontSize: 13, maxWidth: 280 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {run.input_data?.topic || '—'}
                    </div>
                  </td>
                  <td style={{ color: '#64748b', fontSize: 13 }}>{timeAgo(run.started_at || run.created_at)}</td>
                  <td>
                    <Link to={`/runs/${run.id}`} style={{ fontSize: 13 }}>View →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {triggerOpen && (
        <TriggerModal workflow={workflow} onClose={() => setTriggerOpen(false)} />
      )}
    </div>
  );
}
