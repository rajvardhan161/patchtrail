import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteIncident, getIncident } from '../api.js';
import { Severity, Status } from '../components/Labels.jsx';
import { Timeline } from '../components/Timeline.jsx';
import { UpdateForm } from '../components/UpdateForm.jsx';
import { duration, formatDate } from '../format.js';

export function IncidentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getIncident(id, controller.signal)
      .then(setIncident)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      });
    return () => controller.abort();
  }, [id]);

  async function remove() {
    try {
      await deleteIncident(id);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!incident) {
    return error
      ? <p className="alert" role="alert">{error} <Link to="/">Go to all incidents</Link></p>
      : <p className="muted">Loading incident…</p>;
  }

  return (
    <>
      <Link to="/">All incidents</Link>
      <h1>{incident.title}</h1>
      <div className="labels">
        <Severity value={incident.severity} />
        <Status value={incident.status} />
      </div>

      <div className="columns">
        <div>
          <p className="prose">{incident.description}</p>
          <h2>Timeline</h2>
          <Timeline entries={incident.timeline} />
        </div>
        <aside>
          <dl className="facts">
            <dt>Service</dt><dd>{incident.service}</dd>
            <dt>Reported by</dt><dd>{incident.reportedBy}</dd>
            <dt>Started</dt><dd>{formatDate(incident.startedAt)}</dd>
            {incident.resolvedAt && <><dt>Resolved</dt><dd>{formatDate(incident.resolvedAt)}</dd></>}
            <dt>Duration</dt><dd>{duration(incident.startedAt, incident.resolvedAt ?? undefined)}</dd>
          </dl>
          <UpdateForm incident={incident} onUpdated={setIncident} />
          {error && <p className="alert" role="alert">{error}</p>}
          {confirmingDelete ? (
            <div className="actions">
              <span>Delete this incident for good?</span>
              <button className="button" onClick={() => setConfirmingDelete(false)}>Keep it</button>
              <button className="button danger" onClick={remove}>Delete</button>
            </div>
          ) : (
            <button className="button danger" onClick={() => setConfirmingDelete(true)}>Delete incident</button>
          )}
        </aside>
      </div>
    </>
  );
}
