import { useEffect } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useWorkflowStore } from '../../store/workflowStore.js';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: '⬛' },
  { to: '/workflows', label: 'Workflows', icon: '⚙️' },
  { to: '/schedules', label: 'Schedules', icon: '🕐' },
];

export function AppShell() {
  const { connectWebSocket, wsConnected } = useWorkflowStore();
  const location = useLocation();

  useEffect(() => {
    connectWebSocket();
  }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, background: '#0d1526', borderRight: '1px solid #1e293b',
        display: 'flex', flexDirection: 'column', flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 16px', borderBottom: '1px solid #1e293b' }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>
            🤖 AgentFlow
          </div>
          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
            Multi-Agent Automation
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 8px' }}>
          {NAV_ITEMS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 12px', borderRadius: 6, marginBottom: 2,
                fontSize: 14, fontWeight: 500, textDecoration: 'none',
                color: isActive ? '#f1f5f9' : '#64748b',
                background: isActive ? '#1e2d45' : 'transparent',
                transition: 'all 0.15s',
              })}
            >
              <span>{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* WS status */}
        <div style={{
          padding: '12px 16px', borderTop: '1px solid #1e293b',
          display: 'flex', alignItems: 'center', gap: 6,
          fontSize: 11, color: wsConnected ? '#10b981' : '#ef4444',
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: wsConnected ? '#10b981' : '#ef4444',
          }} />
          {wsConnected ? 'Live connected' : 'Disconnected'}
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, overflow: 'auto', background: '#0f172a' }}>
        <Outlet />
      </main>
    </div>
  );
}
