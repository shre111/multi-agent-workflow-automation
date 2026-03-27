import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { workflowsApi } from '../api/client.js';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { WorkflowForm } from '../components/workflows/WorkflowForm.jsx';
import { TriggerModal } from '../components/workflows/TriggerModal.jsx';

const AGENT_COLORS = {
  researcher: '#38bdf8', writer: '#a78bfa', reviewer: '#fb923c',
};

export function WorkflowsPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editWorkflow, setEditWorkflow] = useState(null);
  const [triggerWorkflow, setTriggerWorkflow] = useState(null);

  const { data: workflows = [], isLoading } = useQuery({
    queryKey: ['workflows'],
    queryFn: workflowsApi.list,
    refetchInterval: 15000,
  });

  const deleteMutation = useMutation({
    mutationFn: workflowsApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workflows'] }),
  });

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>
            Workflows
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Configure and trigger your multi-agent automation pipelines
          </p>
        </div>
        <button className="btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setShowCreate(true)}>
          + New Workflow
        </button>
      </div>

      {isLoading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)' }}>
          <span className="spinner" /> Loading…
        </div>
      )}

      {!isLoading && workflows.length === 0 && (
        <div className="card empty-state">
          <div className="empty-state-icon">⚡</div>
          <div className="empty-state-title">No workflows yet</div>
          <div className="empty-state-desc">Create your first workflow to start automating with AI agents.</div>
          <button className="btn-primary" onClick={() => setShowCreate(true)}>Create Workflow</button>
        </div>
      )}

      <div style={{ display: 'grid', gap: 14 }}>
        {workflows.map(wf => (
          <div key={wf.id} className="card" style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 20 }}>

            {/* Left: info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                <Link to={`/workflows/${wf.id}`} style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                  {wf.name}
                </Link>
                <StatusBadge status={wf.status} />
              </div>

              {wf.description && (
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10, lineHeight: 1.5 }}>
                  {wf.description}
                </p>
              )}

              {/* Agent chain pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                {(wf.agent_chain || []).map((agent, i) => (
                  <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{
                      fontSize: 11, padding: '3px 10px', borderRadius: 99, fontWeight: 600,
                      background: `${AGENT_COLORS[agent] || '#6366f1'}15`,
                      color: AGENT_COLORS[agent] || '#6366f1',
                      border: `1px solid ${AGENT_COLORS[agent] || '#6366f1'}30`,
                      textTransform: 'capitalize',
                    }}>
                      {agent}
                    </span>
                    {i < wf.agent_chain.length - 1 && (
                      <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>›</span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Middle: stats */}
            <div style={{ display: 'flex', gap: 20, flexShrink: 0 }}>
              {[
                { val: wf.total_runs || 0,     label: 'runs',      color: 'var(--text-primary)' },
                { val: wf.completed_runs || 0, label: 'completed', color: '#10b981' },
                { val: wf.failed_runs || 0,    label: 'failed',    color: '#f43f5e' },
              ].map(({ val, label, color }) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1 }}>{val}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 3 }}>{label}</div>
                </div>
              ))}
            </div>

            {/* Right: actions */}
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <button className="btn-primary btn-sm" onClick={() => setTriggerWorkflow(wf)}>
                ▶ Run
              </button>
              <button className="btn-secondary btn-sm" onClick={() => setEditWorkflow(wf)}>
                Edit
              </button>
              <button className="btn-ghost btn-sm" onClick={() => {
                if (confirm(`Archive "${wf.name}"?`)) deleteMutation.mutate(wf.id);
              }}>
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      {(showCreate || editWorkflow) && (
        <WorkflowForm workflow={editWorkflow} onClose={() => { setShowCreate(false); setEditWorkflow(null); }} />
      )}
      {triggerWorkflow && (
        <TriggerModal workflow={triggerWorkflow} onClose={() => setTriggerWorkflow(null)} />
      )}
    </div>
  );
}
