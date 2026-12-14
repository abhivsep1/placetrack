import { STATUSES } from '../api/applications';

const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

const isSoon = (d) => {
  if (!d) return false;
  const diff = new Date(d) - new Date();
  return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
};

export default function ApplicationList({ items, onEdit, onDelete, onStatusChange }) {
  if (!items.length) {
    return <p className="empty">No applications found. Add your first one above.</p>;
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Company</th><th>Role</th><th>Status</th><th>Applied</th><th>Next date</th><th>Package</th><th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a._id}>
              <td>
                <strong>{a.company}</strong>
                {a.notes && <div className="notes">{a.notes}</div>}
              </td>
              <td>{a.role}</td>
              <td>
                <select
                  className={`pill status-${a.status.toLowerCase()}`}
                  value={a.status}
                  onChange={(e) => onStatusChange(a, e.target.value)}
                  aria-label={`Status for ${a.company}`}
                >
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </td>
              <td>{fmt(a.appliedDate)}</td>
              <td className={isSoon(a.nextDate) ? 'soon' : ''}>{fmt(a.nextDate)}</td>
              <td>{a.package != null ? `${a.package} LPA` : '—'}</td>
              <td className="row-actions">
                <button className="secondary" onClick={() => onEdit(a)}>Edit</button>
                <button className="danger" onClick={() => onDelete(a)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
