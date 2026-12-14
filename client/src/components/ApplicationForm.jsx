import { useEffect, useState } from 'react';
import { STATUSES } from '../api/applications';

const today = () => new Date().toISOString().slice(0, 10);
const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

const empty = { company: '', role: '', status: 'Applied', appliedDate: today(), nextDate: '', package: '', notes: '' };

// Client-side checks mirror the API rules so users get instant feedback.
// The server still validates everything - never trust the client.
function validate(f) {
  const e = {};
  if (f.company.trim().length < 2) e.company = 'Company must be at least 2 characters';
  if (!f.role.trim()) e.role = 'Role is required';
  if (!f.appliedDate) e.appliedDate = 'Applied date is required';
  else if (f.appliedDate > today()) e.appliedDate = 'Applied date cannot be in the future';
  if (f.package !== '' && Number(f.package) < 0) e.package = 'Package cannot be negative';
  if (f.notes.length > 500) e.notes = 'Notes must be at most 500 characters';
  return e;
}

export default function ApplicationForm({ initial, onSubmit, onCancel, serverErrors = {} }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(
      initial
        ? {
            ...empty,
            ...initial,
            appliedDate: toInputDate(initial.appliedDate),
            nextDate: toInputDate(initial.nextDate),
            package: initial.package ?? '',
            notes: initial.notes ?? '',
          }
        : empty
    );
    setErrors({});
  }, [initial]);

  // Merge API field errors (e.g. if client checks are bypassed) with local ones
  useEffect(() => setErrors((prev) => ({ ...prev, ...serverErrors })), [serverErrors]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    const payload = {
      company: form.company.trim(),
      role: form.role.trim(),
      status: form.status,
      appliedDate: form.appliedDate,
      nextDate: form.nextDate || null,
      package: form.package === '' ? null : Number(form.package),
      notes: form.notes.trim(),
    };
    setSaving(true);
    try {
      const saved = await onSubmit(payload);
      if (!initial && saved) setForm(empty);
    } finally {
      setSaving(false);
    }
  };

  const Err = ({ f }) => (errors[f] ? <small className="error">{errors[f]}</small> : null);

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>{initial ? 'Edit application' : 'Add application'}</h2>
      <div className="grid">
        <label>Company*<input value={form.company} onChange={set('company')} maxLength={100} /><Err f="company" /></label>
        <label>Role*<input value={form.role} onChange={set('role')} maxLength={100} /><Err f="role" /></label>
        <label>Status
          <select value={form.status} onChange={set('status')}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <Err f="status" />
        </label>
        <label>Applied on*<input type="date" value={form.appliedDate} max={today()} onChange={set('appliedDate')} /><Err f="appliedDate" /></label>
        <label>Next OA / interview / deadline<input type="date" value={form.nextDate} onChange={set('nextDate')} /><Err f="nextDate" /></label>
        <label>Package (LPA)<input type="number" min="0" step="0.1" value={form.package} onChange={set('package')} /><Err f="package" /></label>
      </div>
      <label>Notes<textarea rows={2} value={form.notes} onChange={set('notes')} maxLength={500} /><Err f="notes" /></label>
      <div className="actions">
        <button type="submit" disabled={saving}>{saving ? 'Saving…' : initial ? 'Save changes' : 'Add'}</button>
        {initial && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
