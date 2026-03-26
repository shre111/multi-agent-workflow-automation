import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { workflowsApi } from '../api/client.js';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { WorkflowForm } from '../components/workflows/WorkflowForm.jsx';
import { TriggerModal } from '../components/workflows/TriggerModal.jsx';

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
    <div style={{ padding: 32 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Workflows</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
            Configure and manage your multi-agent automation pipelines
          </p>
        </div>
        <button className="btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setShowCreate(true)}>
          + New Workflow
        </button>
      </div>

      {isLoading && <div style={{ color: '#64748b' }}>Loading workflows...</div>}

      {workflows.length === 0 && !isLoading && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>⚙️</div>
          <p style={{ color: '#94a3b8', marginBottom: 16 }}>No workflows yet</p>
          <button className="btn-primary" onClick={() => setShowCreate(true)}>
            Create your first workflow
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gap: 16 }}>
        {workflows.map(wf => (
          <div key={wf.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <Link to={`/workflows/${wf.id}`} style={{ fontWeight: 600, fontSize: 15, color: '#f1f5f9' }}>
                  {wf.name}
                </Link>
                <StatusBadge status={wf.status} />
              </div>
              {wf.description && (
                <p style={{ fontSize: 13, color: '#64748b', marginBottom: 6 }}>{wf.description}</p>
              )}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(wf.agent_chain || []).map((a, i) => (
                  <span key={i} style={{
                    fontSize: 12, padding: '2px 10px', borderRadius: 12,
                    background: '#1e293b', color: '#94a3b8', border: '1px solid #334155',
                  }}>
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
              <div style={{ textAlign: 'center', minWidth: 60 }}>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{wf.total_runs || 0}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>runs</div>
              </div>
              <div style={{ textAlign: 'center', minWidth: 60 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#10b981' }}>{wf.completed_runs || 0}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>done</div>
              </div>

              <button className="btn-primary" onClick={() => setTriggerWorkflow(wf)}
                style={{ fontSize: 13, padding: '7px 14px' }}>
                ▶ Run
              </button>
              <button className="btn-secondary" onClick={() => setEditWorkflow(wf)}
                style={{ fontSize: 13, padding: '7px 12px' }}>
                Edit
              </button>
              <button className="btn-danger" onClick={() => {
                if (confirm(`Archive "${wf.name}"?`)) deleteMutation.mutate(wf.id);
              }}
                style={{ fontSize: 13, padding: '7px 12px' }}>
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      {(showCreate || editWorkflow) && (
        <WorkflowForm
          workflow={editWorkflow}
          onClose={() => { setShowCreate(false); setEditWorkflow(null); }}
        />
      )}
      {triggerWorkflow && (
        <TriggerModal
          workflow={triggerWorkflow}
          onClose={() => setTriggerWorkflow(null)}
        />
      )}
    </div>
  );
}
