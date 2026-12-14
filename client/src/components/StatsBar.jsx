import { STATUSES } from '../api/applications';

export default function StatsBar({ stats }) {
  if (!stats) return null;
  return (
    <section className="stats">
      <div className="stat total">
        <span className="num">{stats.total}</span>
        <span className="label">Total</span>
      </div>
      {STATUSES.map((s) => (
        <div key={s} className={`stat status-${s.toLowerCase()}`}>
          <span className="num">{stats.byStatus[s]}</span>
          <span className="label">{s}</span>
        </div>
      ))}
      <div className="stat upcoming">
        <span className="num">{stats.upcomingThisWeek}</span>
        <span className="label">Due in 7 days</span>
      </div>
    </section>
  );
}
