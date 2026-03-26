import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workflowsApi } from '../../api/client.js';

const DEFAULT_CHAIN = ['researcher', 'writer', 'reviewer'];
const AVAILABLE_AGENTS = ['researcher', 'writer', 'reviewer'];

export function WorkflowForm({ workflow, onClose }) {
  const qc = useQueryClient();
  const isEdit = !!workflow;

  const [form, setForm] = useState({
    name: workflow?.name || '',
    description: workflow?.description || '',
    agent_chain: workflow?.agent_chain || DEFAULT_CHAIN,
  });

  const mutation = useMutation({
    mutationFn: (data) => isEdit
      ? workflowsApi.update(workflow.id, data)
      : workflowsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workflows'] });
      onClose();
    },
  });

  const toggleAgent = (agent) => {
    setForm(f => {
      const chain = f.agent_chain.includes(agent)
        ? f.agent_chain.filter(a => a !== agent)
        : [...f.agent_chain, agent];
      return { ...f, agent_chain: chain };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    mutation.mutate(form);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>{isEdit ? 'Edit Workflow' : 'New Workflow'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Workflow Name *</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Research & Report Generator"
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="What does this workflow do?"
              rows={3}
            />
          </div>
          <div className="form-group">
            <label>Agent Chain</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {AVAILABLE_AGENTS.map(agent => (
                <button
                  type="button"
                  key={agent}
                  onClick={() => toggleAgent(agent)}
                  style={{
                    padding: '6px 14px', borderRadius: 20, fontSize: 13,
                    border: form.agent_chain.includes(agent) ? '1px solid #6366f1' : '1px solid #334155',
                    background: form.agent_chain.includes(agent) ? 'rgba(99,102,241,0.2)' : 'transparent',
                    color: form.agent_chain.includes(agent) ? '#818cf8' : '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  {agent}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>
              Order: {form.agent_chain.join(' → ') || '(none selected)'}
            </div>
          </div>

          {mutation.isError && (
            <div style={{ color: '#ef4444', fontSize: 13, marginBottom: 12 }}>
              {mutation.error.message}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Workflow'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
