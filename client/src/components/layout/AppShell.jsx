import { useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useWorkflowStore } from '../../store/workflowStore.js';

const NAV_ITEMS = [
  { to: '/',          label: 'Dashboard', icon: '▦',  end: true },
  { to: '/workflows', label: 'Workflows', icon: '⚡',  end: false },
  { to: '/runs',      label: 'Runs',      icon: '▶',  end: false },
  { to: '/schedules', label: 'Schedules', icon: '◷',  end: false },
];

export function AppShell() {
  const { connectWebSocket, wsConnected } = useWorkflowStore();

  useEffect(() => { connectWebSocket(); }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* ── Sidebar ── */}
      <aside style={{
        width: 230,
        background: 'linear-gradient(180deg, #070d1a 0%, #080e1b 100%)',
        borderRight: '1px solid #111d32',
        display: 'flex', flexDirection: 'column', flexShrink: 0,
      }}>

        {/* Logo */}
        <div style={{ padding: '22px 20px 18px', borderBottom: '1px solid #111d32' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, boxShadow: '0 2px 8px rgba(99,102,241,0.4)',
            }}>
              🤖
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#f0f4ff', letterSpacing: '-0.01em' }}>
                AgentFlow
              </div>
              <div style={{ fontSize: 10, color: '#3d5275', fontWeight: 500, letterSpacing: '0.03em' }}>
                MULTI-AGENT AI
              </div>
            </div>
          </div>
        </div>

        {/* Nav label */}
        <div style={{ padding: '16px 20px 6px', fontSize: 10, fontWeight: 700, color: '#3d5275', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Navigation
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '0 10px' }}>
          {NAV_ITEMS.map(({ to, label, icon, end }) => (
            <NavLink
              key={to} to={to} end={end}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', borderRadius: 8, marginBottom: 3,
                fontSize: 13, fontWeight: isActive ? 600 : 500,
                textDecoration: 'none',
                color: isActive ? '#f0f4ff' : '#4d6585',
                background: isActive
                  ? 'linear-gradient(90deg, rgba(99,102,241,0.18), rgba(99,102,241,0.06))'
                  : 'transparent',
                borderLeft: isActive ? '2px solid #6366f1' : '2px solid transparent',
                transition: 'all 0.15s',
              })}
            >
              <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom section */}
        <div style={{ padding: '14px 16px', borderTop: '1px solid #111d32' }}>
          {/* WS indicator */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 12px', borderRadius: 8,
            background: wsConnected ? 'rgba(16,185,129,0.07)' : 'rgba(244,63,94,0.07)',
            border: `1px solid ${wsConnected ? 'rgba(16,185,129,0.2)' : 'rgba(244,63,94,0.2)'}`,
          }}>
            <span className={`pulse-dot ${wsConnected ? 'green' : 'red'}`} />
            <span style={{ fontSize: 12, fontWeight: 500, color: wsConnected ? '#10b981' : '#f43f5e' }}>
              {wsConnected ? 'Live updates on' : 'Reconnecting…'}
            </span>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main style={{ flex: 1, overflow: 'auto', background: 'var(--bg-primary)' }}>
        <Outlet />
      </main>
    </div>
  );
}
