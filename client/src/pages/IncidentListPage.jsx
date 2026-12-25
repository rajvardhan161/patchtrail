import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getStats, listIncidents } from '../api.js';
import { Severity, Status } from '../components/Labels.jsx';
import { StatsBar } from '../components/StatsBar.jsx';
import { duration, formatDate } from '../format.js';

const SEARCH_DELAY_MS = 250;

export function IncidentListPage() {
  // Filters live in the URL, so a filtered view can be shared or reloaded.
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const query = params.toString();
  const hasFilters = ['search', 'status', 'severity'].some((key) => params.get(key));

  useEffect(() => {
    const controller = new AbortController();
    // Wait briefly so typing in the search box does not send a request per key.
    const timer = setTimeout(async () => {
      try {
        setResult(await listIncidents(query, controller.signal));
        setError('');
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      }
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    // The list reports connection problems, so a stats failure just shows dashes.
    getStats(controller.signal).then(setStats).catch(() => {});
    return () => controller.abort();
  }, []);

  function setParam(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: key === 'search' });
  }

  return (
    <>
      <h1>Incidents</h1>
      <StatsBar stats={stats} />

      <div className="filters" role="search">
        <input
          type="search"
          aria-label="Search title or service"
          placeholder="Search title or service"
          maxLength="100"
          value={params.get('search') ?? ''}
          onChange={(e) => setParam('search', e.target.value)}
        />
        <select aria-label="Status" value={params.get('status') ?? ''} onChange={(e) => setParam('status', e.target.value)}>
          <option value="">Any status</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
        </select>
        <select aria-label="Severity" value={params.get('severity') ?? ''} onChange={(e) => setParam('severity', e.target.value)}>
          <option value="">Any severity</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {error && <p className="alert" role="alert">{error}</p>}
      {!result && !error && <p className="muted">Loading incidents…</p>}
      {result && !error && result.items.length === 0 && (
        <p className="empty">
          {hasFilters ? 'No incidents match these filters.' : 'No incidents yet. Report one when something breaks.'}
        </p>
      )}
      {result && !error && result.items.length > 0 && (
        <ul className="incident-list">
          {result.items.map((incident) => (
            <li key={incident._id}>
              <Link to={`/incidents/${incident._id}`}>
                <Severity value={incident.severity} />
                <span className="incident-main">
                  <strong>{incident.title}</strong>
                  <span className="muted">{incident.service}, started {formatDate(incident.startedAt)}</span>
                </span>
                <span className="incident-side">
                  <Status value={incident.status} />
                  <span className="muted">{duration(incident.startedAt, incident.resolvedAt ?? undefined)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {result && !error && result.pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button className="button" disabled={result.page <= 1} onClick={() => setParam('page', String(result.page - 1))}>Previous</button>
          <span>Page {result.page} of {result.pages}</span>
          <button className="button" disabled={result.page >= result.pages} onClick={() => setParam('page', String(result.page + 1))}>Next</button>
        </nav>
      )}
    </>
  );
}
