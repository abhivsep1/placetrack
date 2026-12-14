import { STATUSES } from '../api/applications';

export default function Filters({ status, search, onStatusChange, onSearchChange }) {
  return (
    <div className="filters">
      <input
        type="search"
        placeholder="Search company or role…"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        maxLength={100}
      />
      <select value={status} onChange={(e) => onStatusChange(e.target.value)}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
    </div>
  );
}
