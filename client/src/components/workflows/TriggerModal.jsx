import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workflowsApi } from '../../api/client.js';
import { useNavigate } from 'react-router-dom';

export function TriggerModal({ workflow, onClose }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [topic, setTopic] = useState('');
  const [context, setContext] = useState('');

  const mutation = useMutation({
    mutationFn: () => workflowsApi.trigger(workflow.id, { topic, context }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['workflows'] });
      onClose();
      navigate(`/runs/${data.runId}`);
    },
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>🚀 Trigger Workflow</h2>
        <div style={{ fontSize: 14, color: '#94a3b8', marginBottom: 20 }}>
          <strong style={{ color: '#f1f5f9' }}>{workflow.name}</strong>
          <br />{workflow.agent_chain?.join(' → ')}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
          <div className="form-group">
            <label>Topic / Query *</label>
            <input
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="e.g. The impact of AI on software engineering"
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label>Additional Context (optional)</label>
            <textarea
              value={context}
              onChange={e => setContext(e.target.value)}
              placeholder="Any specific focus areas, audience, or requirements..."
              rows={3}
            />
          </div>

          {mutation.isError && (
            <div style={{ color: '#ef4444', fontSize: 13, marginBottom: 12 }}>
              {mutation.error.message}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={mutation.isPending || !topic.trim()}>
              {mutation.isPending ? 'Starting...' : '▶ Run Now'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
