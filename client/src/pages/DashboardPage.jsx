import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { statsApi } from '../api/client.js';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';

function StatCard({ label, value, color }) {
  return (
    <div className="card" style={{ textAlign: 'center', flex: 1 }}>
      <div style={{ fontSize: 32, fontWeight: 700, color: color || '#f1f5f9' }}>{value ?? '—'}</div>
      <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{label}</div>
    </div>
  );
}

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  const now = Date.now();
  const diff = now - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString();
}

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stats'],
    queryFn: statsApi.get,
    refetchInterval: 10000,
  });

  return (
    <div style={{ padding: 32 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Dashboard</h1>
      <p style={{ color: '#64748b', fontSize: 14, marginBottom: 28 }}>
        Last 24 hours overview
      </p>

      {isLoading && <div style={{ color: '#64748b' }}>Loading...</div>}
      {error && <div style={{ color: '#ef4444' }}>Error: {error.message}</div>}

      {data && (
        <>
          <div style={{ display: 'flex', gap: 16, marginBottom: 32 }}>
            <StatCard label="Total Runs" value={data.total_today} />
            <StatCard label="Completed" value={data.completed_today} color="#10b981" />
            <StatCard label="Running" value={data.running_now} color="#3b82f6" />
            <StatCard label="Failed" value={data.failed_today} color="#ef4444" />
          </div>

          <div className="card">
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Recent Runs</h2>
            {data.recent_runs?.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: 14 }}>
                No runs yet.{' '}
                <Link to="/workflows">Go to Workflows</Link> to trigger your first run.
              </p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Workflow</th>
                    <th>Status</th>
                    <th>Trigger</th>
                    <th>Started</th>
                    <th>Duration</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_runs?.map(run => {
                    const duration = run.completed_at && run.started_at
                      ? Math.round((new Date(run.completed_at) - new Date(run.started_at)) / 1000)
                      : null;
                    return (
                      <tr key={run.id}>
                        <td style={{ fontWeight: 500 }}>{run.workflow_name}</td>
                        <td><StatusBadge status={run.status} /></td>
                        <td style={{ color: '#64748b', fontSize: 13 }}>{run.trigger_type}</td>
                        <td style={{ color: '#64748b', fontSize: 13 }}>{timeAgo(run.started_at || run.created_at)}</td>
                        <td style={{ color: '#64748b', fontSize: 13 }}>
                          {duration ? `${duration}s` : run.status === 'running' ? '…' : '—'}
                        </td>
                        <td>
                          <Link to={`/runs/${run.id}`} style={{ fontSize: 13 }}>View →</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
