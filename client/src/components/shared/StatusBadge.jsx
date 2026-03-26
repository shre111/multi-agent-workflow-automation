export function StatusBadge({ status }) {
  const statusMap = {
    pending: { label: 'Pending', cls: 'badge-pending' },
    running: { label: 'Running', cls: 'badge-running' },
    completed: { label: 'Completed', cls: 'badge-completed' },
    failed: { label: 'Failed', cls: 'badge-failed' },
    active: { label: 'Active', cls: 'badge-active' },
    archived: { label: 'Archived', cls: 'badge-pending' },
    cancelled: { label: 'Cancelled', cls: 'badge-pending' },
    approved: { label: 'Approved', cls: 'badge-completed' },
    approved_with_revisions: { label: 'Approved ✓', cls: 'badge-completed' },
    needs_revision: { label: 'Needs Revision', cls: 'badge-running' },
  };

  const { label, cls } = statusMap[status] || { label: status, cls: 'badge-pending' };

  return (
    <span className={`badge ${cls}`}>
      {status === 'running' && <span className="spinner" style={{ width: 10, height: 10, borderWidth: 1.5 }} />}
      {label}
    </span>
  );
}
