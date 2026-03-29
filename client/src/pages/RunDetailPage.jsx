import { useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { runsApi, workflowsApi } from '../api/client.js';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { TaskChain } from '../components/tasks/TaskChain.jsx';
import { useWorkflowStore } from '../store/workflowStore.js';

function formatDuration(start, end) {
  if (!start) return null;
  const sec = Math.round((new Date(end || Date.now()) - new Date(start)) / 1000);
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}m ${sec % 60}s`;
}

export function RunDetailPage() {
  const { runId } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { runStates } = useWorkflowStore();
  const liveState = runStates[runId];

  const { data: run, isLoading } = useQuery({
    queryKey: ['run', runId],
    queryFn: () => runsApi.get(runId),
    refetchInterval: q => {
      const s = q.state.data?.status;
      return s === 'running' || s === 'pending' ? 3000 : false;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => runsApi.cancel(runId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['run', runId] }),
  });

  const rerunMutation = useMutation({
    mutationFn: () => workflowsApi.trigger(run.workflow_id, run.input_data || {}),
    onSuccess: (data) => navigate(`/runs/${data.runId}`),
  });

  useEffect(() => {
    if (!runId) return;
    const es = new EventSource(`/api/runs/${runId}/stream`);
    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (['run_completed', 'run_failed', 'task_completed', 'task_failed'].includes(msg.type)) {
          qc.invalidateQueries({ queryKey: ['run', runId] });
        }
      } catch {}
    };
    return () => es.close();
  }, [runId]);

  if (isLoading) return (
    <div style={{ padding: 40, display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)' }}>
      <span className="spinner" /> Loading run…
    </div>
  );
  if (!run) return (
    <div style={{ padding: 40, color: 'var(--error)' }}>Run not found</div>
  );

  const status = liveState?.status || run.status;
  const duration = formatDuration(run.started_at, run.completed_at);
  const completedTasks = (run.tasks || []).filter(t => t.status === 'completed').length;
  const totalTasks = (run.tasks || []).length;
  const progress = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1100 }}>
      {/* Breadcrumb */}
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 22, display: 'flex', alignItems: 'center', gap: 6 }}>
        <Link to="/workflows" style={{ color: 'var(--text-muted)' }}>Workflows</Link>
        <span>›</span>
        <Link to={`/workflows/${run.workflow_id}`} style={{ color: 'var(--text-muted)' }}>Workflow</Link>
        <span>›</span>
        <span style={{ color: 'var(--text-secondary)' }}>Run</span>
      </div>

      {/* Header card */}
      <div className="card" style={{ marginBottom: 20, padding: '22px 26px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>

          {/* Status icon */}
          <div style={{
            width: 48, height: 48, borderRadius: 12, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
            background: status === 'completed' ? 'rgba(16,185,129,0.12)' :
                        status === 'failed' ? 'rgba(244,63,94,0.12)' :
                        status === 'running' ? 'rgba(56,189,248,0.12)' : 'var(--bg-tertiary)',
            border: `1px solid ${
              status === 'completed' ? 'rgba(16,185,129,0.3)' :
              status === 'failed' ? 'rgba(244,63,94,0.3)' :
              status === 'running' ? 'rgba(56,189,248,0.3)' : 'var(--border-light)'
            }`,
          }}>
            {status === 'completed' ? '✅' : status === 'failed' ? '❌' : status === 'running' ? '⚡' : '⏳'}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
              <h1 style={{ fontSize: 18, fontWeight: 700 }}>Workflow Run</h1>
              <StatusBadge status={status} />
              <span style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 99,
                background: 'var(--bg-tertiary)', color: 'var(--text-muted)', fontWeight: 600,
                textTransform: 'uppercase', letterSpacing: '0.06em',
              }}>
                {run.trigger_type}
              </span>
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)', marginBottom: run.input_data ? 10 : 0 }}>
              {runId}
            </div>
            {run.input_data?.topic && (
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', display: 'flex', gap: 6 }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: 12, marginTop: 1 }}>TOPIC</span>
                <span style={{ fontWeight: 500 }}>{run.input_data.topic}</span>
              </div>
            )}
          </div>

          {/* Meta */}
          <div style={{ display: 'flex', gap: 24, flexShrink: 0, textAlign: 'center', alignItems: 'flex-start' }}>
            {[
              { label: 'Duration',   val: duration || (status === 'running' ? 'running…' : '—'), mono: true },
              { label: 'Tasks Done', val: `${completedTasks} / ${totalTasks}` },
              { label: 'Started',    val: run.started_at ? new Date(run.started_at).toLocaleTimeString() : '—' },
            ].map(({ label, val, mono }) => (
              <div key={label}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: 14, fontWeight: 700, fontFamily: mono ? 'monospace' : 'inherit', color: status === 'running' && label === 'Duration' ? 'var(--running)' : 'var(--text-primary)' }}>
                  {val}
                </div>
              </div>
            ))}

            {/* Action buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginLeft: 8 }}>
              {(status === 'running' || status === 'pending') && (
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => { if (confirm('Cancel this run?')) cancelMutation.mutate(); }}
                  disabled={cancelMutation.isPending}
                  style={{ fontSize: 12, whiteSpace: 'nowrap' }}
                >
                  {cancelMutation.isPending ? <><span className="spinner" /> Cancelling…</> : '⏹ Cancel Run'}
                </button>
              )}
              {(status === 'completed' || status === 'failed' || status === 'cancelled') && (
                <button
                  className="btn-primary btn-sm"
                  onClick={() => rerunMutation.mutate()}
                  disabled={rerunMutation.isPending}
                  style={{ fontSize: 12, whiteSpace: 'nowrap' }}
                >
                  {rerunMutation.isPending ? <><span className="spinner" /> Starting…</> : '↩ Re-run'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Progress bar */}
        {totalTasks > 0 && (
          <div style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Progress</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: status === 'completed' ? 'var(--success)' : 'var(--text-secondary)' }}>{progress}%</span>
            </div>
            <div style={{ height: 4, background: 'var(--bg-tertiary)', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: 99,
                width: `${progress}%`,
                background: status === 'failed' ? 'var(--error)' : status === 'completed' ? 'var(--success)' : 'linear-gradient(90deg, #6366f1, #38bdf8)',
                transition: 'width 0.5s ease',
              }} />
            </div>
          </div>
        )}

        {run.error_message && (
          <div style={{ marginTop: 14, padding: '10px 14px', background: 'var(--error-bg)', borderRadius: 8, color: 'var(--error)', fontSize: 13, border: '1px solid rgba(244,63,94,0.25)' }}>
            ⚠ {run.error_message}
          </div>
        )}
      </div>

      {/* Agent pipeline */}
      <div className="card" style={{ padding: '22px 26px' }}>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 3 }}>Agent Pipeline</h2>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Click any agent node to view its output</p>
        </div>
        <TaskChain tasks={run.tasks || []} runState={liveState} />
      </div>
    </div>
  );
}
