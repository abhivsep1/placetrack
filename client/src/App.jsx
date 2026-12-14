import { useCallback, useEffect, useState } from 'react';
import {
  getApplications, getStats, createApplication, updateApplication, deleteApplication, toErrorInfo,
} from './api/applications';
import StatsBar from './components/StatsBar';
import Filters from './components/Filters';
import ApplicationForm from './components/ApplicationForm';
import ApplicationList from './components/ApplicationList';

export default function App() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // Debounce search so we don't call the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (status) params.status = status;
      if (debouncedSearch) params.search = debouncedSearch;
      const [list, s] = await Promise.all([getApplications(params), getStats()]);
      setItems(list);
      setStats(s);
    } catch (err) {
      setError(toErrorInfo(err).message);
    } finally {
      setLoading(false);
    }
  }, [status, debouncedSearch]);

  useEffect(() => { load(); }, [load]);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const handleSubmit = async (payload) => {
    setError('');
    setFieldErrors({});
    try {
      if (editing) {
        await updateApplication(editing._id, payload);
        setEditing(null);
        flash('Application updated');
      } else {
        await createApplication(payload);
        flash('Application added');
      }
      await load();
      return true;
    } catch (err) {
      const info = toErrorInfo(err);
      setError(info.message);
      setFieldErrors(info.fieldErrors);
      return false;
    }
  };

  const handleStatusChange = async (app, newStatus) => {
    try {
      await updateApplication(app._id, { status: newStatus });
      flash(`${app.company} moved to ${newStatus}`);
      await load();
    } catch (err) {
      setError(toErrorInfo(err).message);
    }
  };

  const handleDelete = async (app) => {
    if (!window.confirm(`Delete application for ${app.company}?`)) return;
    try {
      await deleteApplication(app._id);
      if (editing?._id === app._id) setEditing(null);
      flash('Application deleted');
      await load();
    } catch (err) {
      setError(toErrorInfo(err).message);
    }
  };

  return (
    <div className="container">
      <header>
        <h1>PlaceTrack</h1>
        <p>Track every placement application, OA and interview in one place.</p>
      </header>

      <StatsBar stats={stats} />

      {error && <div className="alert error-alert" role="alert">{error}</div>}
      {notice && <div className="alert success-alert">{notice}</div>}

      <ApplicationForm
        initial={editing}
        onSubmit={handleSubmit}
        onCancel={() => setEditing(null)}
        serverErrors={fieldErrors}
      />

      <section className="card">
        <Filters status={status} search={search} onStatusChange={setStatus} onSearchChange={setSearch} />
        {loading ? <p className="empty">Loading…</p> : (
          <ApplicationList
            items={items}
            onEdit={(a) => { setEditing(a); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
          />
        )}
      </section>
    </div>
  );
}
