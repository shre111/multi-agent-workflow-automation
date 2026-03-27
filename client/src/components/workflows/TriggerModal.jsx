import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workflowsApi } from '../../api/client.js';
import { useNavigate } from 'react-router-dom';

const EXAMPLE_TOPICS = [
  'The impact of AI on software engineering jobs',
  'Climate change solutions in 2025',
  'Future of remote work and productivity',
  'Blockchain technology in supply chain management',
];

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
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 24 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.2))',
            border: '1px solid rgba(99,102,241,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
          }}>
            🚀
          </div>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 3 }}>Trigger Workflow</h2>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              <span style={{ color: 'var(--accent-light)', fontWeight: 600 }}>{workflow.name}</span>
              {'  ·  '}
              {(workflow.agent_chain || []).map((a, i, arr) => (
                <span key={i}>
                  <span style={{ fontSize: 11 }}>{a}</span>
                  {i < arr.length - 1 && <span style={{ color: 'var(--text-muted)', margin: '0 4px' }}>›</span>}
                </span>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
          {/* Topic input */}
          <div className="form-group">
            <label>Topic / Query *</label>
            <textarea
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="e.g. The impact of artificial intelligence on modern software development"
              required
              autoFocus
              rows={3}
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Example topics */}
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>
              Quick examples
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {EXAMPLE_TOPICS.map(t => (
                <button
                  key={t} type="button"
                  onClick={() => setTopic(t)}
                  style={{
                    fontSize: 11, padding: '4px 10px', borderRadius: 99,
                    background: topic === t ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                    border: `1px solid ${topic === t ? 'rgba(99,102,241,0.4)' : 'var(--border-light)'}`,
                    color: topic === t ? 'var(--accent-light)' : 'var(--text-secondary)',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Context */}
          <div className="form-group">
            <label>Additional Context <span style={{ fontWeight: 400, textTransform: 'none', color: 'var(--text-muted)' }}>(optional)</span></label>
            <textarea
              value={context}
              onChange={e => setContext(e.target.value)}
              placeholder="Specific focus areas, target audience, tone, length requirements…"
              rows={2}
              style={{ resize: 'vertical' }}
            />
          </div>

          {mutation.isError && (
            <div style={{ padding: '10px 14px', background: 'var(--error-bg)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: 8, color: 'var(--error)', fontSize: 13, marginBottom: 16 }}>
              ⚠ {mutation.error.message}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={mutation.isPending || !topic.trim()}>
              {mutation.isPending
                ? <><span className="spinner" /> Starting…</>
                : '▶ Run Now'
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
