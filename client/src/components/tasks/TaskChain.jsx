import { useState } from 'react';
import { StatusBadge } from '../shared/StatusBadge.jsx';
import { StreamViewer } from '../agents/StreamViewer.jsx';

const AGENTS = {
  researcher: { icon: '🔬', color: '#38bdf8', label: 'Researcher', desc: 'Research & analysis' },
  writer:     { icon: '✍️', color: '#a78bfa', label: 'Writer',     desc: 'Document drafting' },
  reviewer:   { icon: '🔍', color: '#fb923c', label: 'Reviewer',   desc: 'Review & refinement' },
};

export function TaskChain({ tasks = [], runState }) {
  const [expandedTask, setExpandedTask] = useState(null);

  if (!tasks.length) {
    return (
      <div style={{ textAlign: 'center', padding: '28px', color: 'var(--text-secondary)', fontSize: 13 }}>
        <span className="spinner" style={{ marginRight: 8 }} />
        Initializing agent pipeline…
      </div>
    );
  }

  return (
    <div>
      {/* ── Pipeline visual ── */}
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 0, marginBottom: 24, overflowX: 'auto', paddingBottom: 4 }}>
        {tasks.map((task, i) => {
          const dbStatus = task.status;
          const storeStatus = runState?.tasks?.[task.id]?.status;
          // Trust DB for terminal states; use live store only for active transitions
          const liveStatus = (dbStatus === 'completed' || dbStatus === 'failed')
            ? dbStatus
            : (storeStatus || dbStatus);
          const agent = AGENTS[task.agent_type] || { icon: '🤖', color: '#6366f1', label: task.agent_type, desc: '' };
          const isExpanded = expandedTask === task.id;
          const isRunning = liveStatus === 'running';
          const isDone = liveStatus === 'completed';
          const isFailed = liveStatus === 'failed';

          return (
            <div key={task.id} style={{ display: 'flex', alignItems: 'center' }}>
              {/* Node */}
              <div
                onClick={() => setExpandedTask(isExpanded ? null : task.id)}
                className={`pipeline-node ${isRunning ? 'running' : ''} ${isExpanded ? 'active' : ''}`}
                style={{
                  '--node-color': agent.color,
                  borderColor: isExpanded ? agent.color : isFailed ? '#f43f5e' : isDone ? '#10b98130' : 'var(--border-light)',
                  background: isExpanded
                    ? `linear-gradient(135deg, ${agent.color}12, ${agent.color}06)`
                    : isDone ? 'rgba(16,185,129,0.04)' : 'var(--bg-tertiary)',
                  minWidth: 160,
                }}
              >
                {/* Status ring */}
                <div style={{
                  width: 48, height: 48, borderRadius: '50%', margin: '0 auto 10px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 22,
                  background: `${agent.color}15`,
                  border: `2px solid ${
                    isRunning ? agent.color :
                    isDone ? '#10b98160' :
                    isFailed ? '#f43f5e60' : agent.color + '30'
                  }`,
                  boxShadow: isRunning ? `0 0 12px ${agent.color}40` : 'none',
                  transition: 'all 0.3s',
                }}>
                  {isDone
                    ? <span style={{ color: '#10b981', fontSize: 20 }}>✓</span>
                    : isFailed
                    ? <span style={{ color: '#f43f5e', fontSize: 20 }}>✕</span>
                    : task.agent_type === 'researcher' ? '🔬'
                    : task.agent_type === 'writer' ? '✍️' : '🔍'
                  }
                </div>

                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4, color: 'var(--text-primary)' }}>
                  {agent.label}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 8 }}>
                  {agent.desc}
                </div>
                <StatusBadge status={liveStatus} />

                {/* Expand hint */}
                <div style={{ fontSize: 10, color: agent.color, marginTop: 8, fontWeight: 600 }}>
                  {isExpanded ? '▲ collapse' : '▼ view output'}
                </div>
              </div>

              {/* Arrow */}
              {i < tasks.length - 1 && (
                <div style={{ padding: '0 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <div style={{ width: 32, height: 2, background: isDone ? '#10b98140' : 'var(--border)' }} />
                  <div style={{ fontSize: 12, color: isDone ? '#10b98180' : 'var(--text-muted)', marginTop: -1 }}>▶</div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Expanded output panel ── */}
      {expandedTask && (() => {
        const task = tasks.find(t => t.id === expandedTask);
        if (!task) return null;
        const dbStatus = task.status;
        const storeStatus = runState?.tasks?.[task.id]?.status;
        const liveStatus = (dbStatus === 'completed' || dbStatus === 'failed')
          ? dbStatus
          : (storeStatus || dbStatus);
        const agent = AGENTS[task.agent_type] || { icon: '🤖', color: '#6366f1', label: task.agent_type };

        return (
          <div style={{
            border: `1px solid ${agent.color}35`,
            borderRadius: 12, padding: 24,
            background: `linear-gradient(135deg, ${agent.color}06, transparent)`,
            animation: 'fadeIn 0.2s ease',
          }}>
            {/* Panel header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 8, display: 'flex',
                alignItems: 'center', justifyContent: 'center', fontSize: 18,
                background: `${agent.color}18`, border: `1px solid ${agent.color}30`,
              }}>
                {task.agent_type === 'researcher' ? '🔬' : task.agent_type === 'writer' ? '✍️' : '🔍'}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{agent.label} Agent</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  Step {task.sequence_num + 1} of {tasks.length}
                </div>
              </div>
              <StatusBadge status={liveStatus} />
              {task.tokens_used > 0 && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>
                  {task.tokens_used.toLocaleString()} tokens
                </span>
              )}
              <button
                onClick={() => setExpandedTask(null)}
                className="btn-ghost btn-sm"
                style={{ marginLeft: 'auto' }}
              >
                ✕
              </button>
            </div>

            <StreamViewer taskId={task.id} taskStatus={liveStatus} />
          </div>
        );
      })()}
    </div>
  );
}
