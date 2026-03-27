export function StatusBadge({ status }) {
  const map = {
    pending:                { label: 'Pending',          cls: 'badge-pending' },
    running:                { label: 'Running',          cls: 'badge-running',   dot: true },
    completed:              { label: 'Completed',        cls: 'badge-completed' },
    failed:                 { label: 'Failed',           cls: 'badge-failed' },
    active:                 { label: 'Active',           cls: 'badge-active' },
    archived:               { label: 'Archived',         cls: 'badge-pending' },
    cancelled:              { label: 'Cancelled',        cls: 'badge-pending' },
    approved:               { label: '✓ Approved',       cls: 'badge-completed' },
    approved_with_revisions:{ label: '✓ Approved',       cls: 'badge-completed' },
    needs_revision:         { label: '↻ Needs Revision', cls: 'badge-running' },
  };

  const { label, cls, dot } = map[status] || { label: status, cls: 'badge-pending' };

  return (
    <span className={`badge ${cls}`}>
      {dot
        ? <span className="spinner" style={{ width: 8, height: 8, borderWidth: 1.5 }} />
        : null
      }
      {label}
    </span>
  );
}
