import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { statsApi } from '../api/client.js';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';

const STAT_CONFIG = [
  { key: 'total_today',     label: 'Total Runs',  accent: '#6366f1', icon: '◈' },
  { key: 'completed_today', label: 'Completed',   accent: '#10b981', icon: '✓' },
  { key: 'running_now',     label: 'Running Now', accent: '#38bdf8', icon: '⟳' },
  { key: 'failed_today',    label: 'Failed',      accent: '#f43f5e', icon: '✕' },
];

function StatCard({ label, value, accent, icon }) {
  return (
    <div className="stat-card" style={{ '--card-accent': accent }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12,
      }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
          {label}
        </span>
        <span style={{
          width: 30, height: 30, borderRadius: 8, fontSize: 14, fontWeight: 700,
          background: `${accent}18`, color: accent,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid ${accent}30`,
        }}>
          {icon}
        </span>
      </div>
      <div className="stat-value" style={{ color: accent }}>{value ?? '—'}</div>
    </div>
  );
}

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

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stats'],
    queryFn: statsApi.get,
    refetchInterval: 8000,
  });

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>
          Dashboard
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          Live overview of your multi-agent automation — last 24 hours
        </p>
      </div>

      {isLoading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)' }}>
          <span className="spinner" /> Loading stats…
        </div>
      )}
      {error && (
        <div style={{ padding: '12px 16px', background: 'var(--error-bg)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: 8, color: 'var(--error)', fontSize: 13 }}>
          ⚠ {error.message}
        </div>
      )}

      {data && (
        <>
          {/* Stats row */}
          <div style={{ display: 'flex', gap: 14, marginBottom: 32 }}>
            {STAT_CONFIG.map(cfg => (
              <StatCard key={cfg.key} label={cfg.label} value={data[cfg.key]} accent={cfg.accent} icon={cfg.icon} />
            ))}
          </div>

          {/* Recent runs */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{
              padding: '18px 24px', borderBottom: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div>
                <h2 style={{ fontSize: 15, fontWeight: 700 }}>Recent Runs</h2>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>Latest workflow executions</p>
              </div>
              <Link to="/workflows" className="btn-secondary btn-sm" style={{ borderRadius: 6, textDecoration: 'none', padding: '6px 14px', fontSize: 12 }}>
                View all →
              </Link>
            </div>

            {!data.recent_runs?.length ? (
              <div className="empty-state">
                <div className="empty-state-icon">🚀</div>
                <div className="empty-state-title">No runs yet</div>
                <div className="empty-state-desc">Trigger your first workflow to see results here.</div>
                <Link to="/workflows" className="btn-primary" style={{ textDecoration: 'none' }}>
                  Go to Workflows
                </Link>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Workflow</th>
                    <th>Status</th>
                    <th>Trigger</th>
                    <th>Started</th>
                    <th>Duration</th>
                    <th style={{ width: 60 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_runs.map(run => (
                    <tr key={run.id}>
                      <td>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {run.workflow_name}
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
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {timeAgo(run.started_at || run.created_at)}
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontFamily: 'monospace', fontSize: 12 }}>
                        {run.status === 'running'
                          ? <span style={{ color: 'var(--running)' }}>running…</span>
                          : formatDuration(run.started_at, run.completed_at)
                        }
                      </td>
                      <td>
                        <Link to={`/runs/${run.id}`}
                          style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-light)', padding: '4px 10px', borderRadius: 6, background: 'var(--accent-glow)', border: '1px solid rgba(99,102,241,0.2)' }}>
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
