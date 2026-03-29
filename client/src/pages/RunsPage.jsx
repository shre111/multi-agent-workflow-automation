import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { runsApi } from '../api/client.js';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Running', value: 'running' },
  { label: 'Completed', value: 'completed' },
  { label: 'Failed', value: 'failed' },
  { label: 'Pending', value: 'pending' },
];

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

function formatDuration(start, end) {
  if (!start) return '—';
  const sec = Math.round((new Date(end || Date.now()) - new Date(start)) / 1000);
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}m ${sec % 60}s`;
}

export function RunsPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data: runs = [], isLoading } = useQuery({
    queryKey: ['runs', statusFilter],
    queryFn: () => runsApi.list(statusFilter),
    refetchInterval: 10000,
  });

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>
            All Runs
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Complete history of workflow executions across all pipelines
          </p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              style={{
                fontSize: 12, padding: '6px 14px', borderRadius: 99, fontWeight: 600,
                background: statusFilter === f.value ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                border: `1px solid ${statusFilter === f.value ? 'rgba(99,102,241,0.4)' : 'var(--border-light)'}`,
                color: statusFilter === f.value ? 'var(--accent-light)' : 'var(--text-secondary)',
                cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)' }}>
          <span className="spinner" /> Loading runs…
        </div>
      )}

      {!isLoading && runs.length === 0 && (
        <div className="card empty-state">
          <div className="empty-state-icon">🚀</div>
          <div className="empty-state-title">No runs found</div>
          <div className="empty-state-desc">
            {statusFilter ? `No ${statusFilter} runs yet.` : 'Trigger a workflow to see runs here.'}
          </div>
          <Link to="/workflows" className="btn-primary" style={{ textDecoration: 'none' }}>
            Go to Workflows
          </Link>
        </div>
      )}

      {runs.length > 0 && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table>
            <thead>
              <tr>
                <th>Workflow</th>
                <th>Topic</th>
                <th>Status</th>
                <th>Trigger</th>
                <th>Started</th>
                <th>Duration</th>
                <th style={{ width: 60 }}></th>
              </tr>
            </thead>
            <tbody>
              {runs.map(run => (
                <tr key={run.id}>
                  <td>
                    <Link
                      to={`/workflows/${run.workflow_id}`}
                      style={{ fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none' }}
                    >
                      {run.workflow_name}
                    </Link>
                  </td>
                  <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {run.input_data?.topic || '—'}
                    </span>
                  </td>
                  <td><StatusBadge status={run.status} /></td>
                  <td>
                    <span style={{
                      fontSize: 11, padding: '2px 8px', borderRadius: 99,
                      background: 'var(--bg-tertiary)', color: 'var(--text-secondary)',
                      fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em',
                    }}>
                      {run.trigger_type}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                    {timeAgo(run.started_at || run.created_at)}
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontFamily: 'monospace', fontSize: 12 }}>
                    {run.status === 'running'
                      ? <span style={{ color: 'var(--running)' }}>running…</span>
                      : formatDuration(run.started_at, run.completed_at)
                    }
                  </td>
                  <td>
                    <Link
                      to={`/runs/${run.id}`}
                      style={{
                        fontSize: 12, fontWeight: 600, color: 'var(--accent-light)',
                        padding: '4px 10px', borderRadius: 6,
                        background: 'var(--accent-glow)', border: '1px solid rgba(99,102,241,0.2)',
                        textDecoration: 'none',
                      }}
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
