import { useState } from 'react';
import { StatusBadge } from '../shared/StatusBadge.jsx';
import { StreamViewer } from '../agents/StreamViewer.jsx';

const AGENT_ICONS = { researcher: '🔬', writer: '✍️', reviewer: '🔍' };
const AGENT_COLORS = {
  researcher: { border: '#0ea5e9', bg: 'rgba(14,165,233,0.08)' },
  writer: { border: '#a855f7', bg: 'rgba(168,85,247,0.08)' },
  reviewer: { border: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
};

export function TaskChain({ tasks = [], runState }) {
  const [expandedTask, setExpandedTask] = useState(null);

  if (tasks.length === 0) {
    return <div style={{ color: '#64748b', fontSize: 14 }}>No tasks yet</div>;
  }

  return (
    <div>
      {/* Chain visualization */}
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 0, marginBottom: 24, overflow: 'auto' }}>
        {tasks.map((task, i) => {
          const liveState = runState?.tasks?.[task.id];
          const status = liveState?.status || task.status;
          const agentType = task.agent_type;
          const colors = AGENT_COLORS[agentType] || { border: '#334155', bg: 'rgba(51,65,85,0.1)' };
          const isExpanded = expandedTask === task.id;

          return (
            <div key={task.id} style={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
              {/* Task Node */}
              <div
                onClick={() => setExpandedTask(isExpanded ? null : task.id)}
                style={{
                  background: colors.bg, border: `1px solid ${colors.border}`,
                  borderRadius: 10, padding: '14px 18px', cursor: 'pointer',
                  minWidth: 160, textAlign: 'center',
                  transition: 'all 0.15s',
                  boxShadow: isExpanded ? `0 0 0 2px ${colors.border}` : 'none',
                }}
              >
                <div style={{ fontSize: 24, marginBottom: 6 }}>
                  {AGENT_ICONS[agentType] || '🤖'}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, textTransform: 'capitalize' }}>
                  {agentType}
                </div>
                <StatusBadge status={status} />
                {task.tokens_used > 0 && (
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    {task.tokens_used.toLocaleString()} tokens
                  </div>
                )}
              </div>

              {/* Arrow connector */}
              {i < tasks.length - 1 && (
                <div style={{
                  padding: '0 8px', color: '#334155', fontSize: 20,
                  flexShrink: 0,
                }}>
                  →
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Expanded output panel */}
      {expandedTask && (() => {
        const task = tasks.find(t => t.id === expandedTask);
        if (!task) return null;
        const liveState = runState?.tasks?.[task.id];
        const status = liveState?.status || task.status;
        const colors = AGENT_COLORS[task.agent_type] || { border: '#334155' };

        return (
          <div style={{
            border: `1px solid ${colors.border}`,
            borderRadius: 10, padding: 20,
            background: 'rgba(0,0,0,0.2)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <span style={{ fontSize: 20 }}>{AGENT_ICONS[task.agent_type]}</span>
              <span style={{ fontWeight: 600, textTransform: 'capitalize', fontSize: 15 }}>
                {task.agent_type} Agent Output
              </span>
              <StatusBadge status={status} />
              <button
                onClick={() => setExpandedTask(null)}
                style={{ marginLeft: 'auto', background: 'none', color: '#64748b', padding: '4px 8px' }}
              >
                ✕ Close
              </button>
            </div>
            <StreamViewer taskId={task.id} taskStatus={status} />
          </div>
        );
      })()}
    </div>
  );
}
