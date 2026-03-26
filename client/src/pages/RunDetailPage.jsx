import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { runsApi } from '../api/client.js';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { TaskChain } from '../components/tasks/TaskChain.jsx';
import { useWorkflowStore } from '../store/workflowStore.js';

function formatDuration(start, end) {
  if (!start) return '—';
  const s = new Date(start);
  const e = end ? new Date(end) : new Date();
  const sec = Math.round((e - s) / 1000);
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}m ${sec % 60}s`;
}

export function RunDetailPage() {
  const { runId } = useParams();
  const qc = useQueryClient();
  const { runStates } = useWorkflowStore();
  const liveState = runStates[runId];

  const { data: run, isLoading } = useQuery({
    queryKey: ['run', runId],
    queryFn: () => runsApi.get(runId),
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      return status === 'running' || status === 'pending' ? 3000 : false;
    },
  });

  // Subscribe to SSE run stream for real-time events
  useEffect(() => {
    if (!runId) return;
    const es = new EventSource(`/api/runs/${runId}/stream`);
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (['run_completed', 'run_failed', 'task_completed', 'task_failed'].includes(msg.type)) {
          qc.invalidateQueries({ queryKey: ['run', runId] });
        }
      } catch {}
    };
    return () => es.close();
  }, [runId]);

  if (isLoading) return <div style={{ padding: 32, color: '#64748b' }}>Loading run...</div>;
  if (!run) return <div style={{ padding: 32, color: '#ef4444' }}>Run not found</div>;

  const status = liveState?.status || run.status;

  return (
    <div style={{ padding: 32, maxWidth: 1100 }}>
      {/* Breadcrumb */}
      <div style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>
        <Link to="/workflows" style={{ color: '#64748b' }}>Workflows</Link>
        {' / '}
        <Link to={`/workflows/${run.workflow_id}`} style={{ color: '#64748b' }}>Workflow</Link>
        {' / '}
        <span style={{ color: '#f1f5f9' }}>Run</span>
      </div>

      {/* Header */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <h1 style={{ fontSize: 18, fontWeight: 700 }}>Workflow Run</h1>
              <StatusBadge status={status} />
              <span style={{ fontSize: 12, color: '#64748b', textTransform: 'uppercase' }}>
                {run.trigger_type}
              </span>
            </div>
            <div style={{ fontSize: 13, color: '#64748b', fontFamily: 'monospace' }}>
              {runId}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 24 }}>
            <div>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 2 }}>Duration</div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>
                {formatDuration(run.started_at, run.completed_at)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 2 }}>Started</div>
              <div style={{ fontSize: 14 }}>
                {run.started_at ? new Date(run.started_at).toLocaleTimeString() : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Input data */}
        {run.input_data && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #1e293b' }}>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>INPUT</div>
            <div style={{ fontSize: 14 }}>
              <strong>Topic: </strong>{run.input_data.topic}
              {run.input_data.context && (
                <span style={{ color: '#64748b', marginLeft: 8 }}>— {run.input_data.context}</span>
              )}
            </div>
          </div>
        )}

        {run.error_message && (
          <div style={{ marginTop: 12, padding: 12, background: 'rgba(239,68,68,0.1)', borderRadius: 6, color: '#ef4444', fontSize: 13 }}>
            ⚠️ {run.error_message}
          </div>
        )}
      </div>

      {/* Agent chain */}
      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Agent Pipeline</h2>
        <TaskChain tasks={run.tasks || []} runState={liveState} />
      </div>
    </div>
  );
}
