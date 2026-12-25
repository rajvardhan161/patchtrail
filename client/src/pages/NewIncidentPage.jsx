import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createIncident } from '../api.js';
import { Field } from '../components/Field.jsx';
import { useStoredName } from '../hooks/useStoredName.js';

export function NewIncidentPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', service: '', severity: 'medium', startedAt: '', description: '' });
  const [reportedBy, setReportedBy] = useStoredName();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const bind = (key) => ({
    value: form[key],
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const incident = await createIncident({
        ...form,
        reportedBy,
        // The input gives local time; the API stores UTC. Empty means "now".
        startedAt: form.startedAt ? new Date(form.startedAt).toISOString() : undefined,
      });
      navigate(`/incidents/${incident._id}`);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <form className="panel narrow" onSubmit={submit} noValidate>
      <h1>Report an incident</h1>
      <Field label="Title" error={error?.details?.title}>
        <input maxLength="120" placeholder="Checkout requests timing out" {...bind('title')} />
      </Field>
      <div className="field-row">
        <Field label="Affected service" error={error?.details?.service}>
          <input maxLength="60" placeholder="payments-api" {...bind('service')} />
        </Field>
        <Field label="Severity" error={error?.details?.severity}>
          <select {...bind('severity')}>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </Field>
      </div>
      <Field label="What are you seeing?" error={error?.details?.description}>
        <textarea rows="5" maxLength="2000" {...bind('description')} />
      </Field>
      <div className="field-row">
        <Field label="Started at (leave empty for now)" error={error?.details?.startedAt}>
          <input type="datetime-local" {...bind('startedAt')} />
        </Field>
        <Field label="Your name" error={error?.details?.reportedBy}>
          <input maxLength="60" autoComplete="name" value={reportedBy} onChange={(e) => setReportedBy(e.target.value)} />
        </Field>
      </div>
      {error && <p className="alert" role="alert">{error.message}</p>}
      <div className="actions">
        <Link to="/" className="button">Cancel</Link>
        <button className="button primary" disabled={busy}>{busy ? 'Reporting…' : 'Report incident'}</button>
      </div>
    </form>
  );
}
