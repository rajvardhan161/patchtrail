import { useState } from 'react';
import { addNote, changeStatus } from '../api.js';
import { useStoredName } from '../hooks/useStoredName.js';
import { Field } from './Field.jsx';

// Mirrors TRANSITIONS on the server, which has the final say.
const ACTIONS = {
  open: [['investigating', 'Start investigating'], ['resolved', 'Resolve']],
  investigating: [['resolved', 'Resolve']],
  resolved: [['investigating', 'Reopen']],
};

/** One message box; the button decides whether it is a note or a status change. */
export function UpdateForm({ incident, onUpdated }) {
  const [message, setMessage] = useState('');
  const [author, setAuthor] = useStoredName();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function send(action) {
    setBusy(true);
    setError(null);
    try {
      onUpdated(await action());
      setMessage('');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="panel"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send(() => addNote(incident._id, { message, author }));
      }}
    >
      <h2>Add an update</h2>
      <Field label="What happened?" error={error?.details?.message}>
        <textarea rows="3" maxLength="1000" value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <Field label="Your name" error={error?.details?.author}>
        <input maxLength="60" autoComplete="name" value={author} onChange={(e) => setAuthor(e.target.value)} />
      </Field>
      {error && <p className="alert" role="alert">{error.message}</p>}
      <div className="actions">
        <button className="button" disabled={busy}>Add note</button>
        {ACTIONS[incident.status].map(([status, label]) => (
          <button
            key={status}
            type="button"
            className="button primary"
            disabled={busy}
            onClick={() => send(() => changeStatus(incident._id, { status, message, author }))}
          >
            {label}
          </button>
        ))}
      </div>
    </form>
  );
}
