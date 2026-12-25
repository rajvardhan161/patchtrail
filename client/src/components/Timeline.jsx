import { formatDate } from '../format.js';

export function Timeline({ entries }) {
  return (
    <ol className="timeline">
      {entries.map((entry) => (
        <li key={entry._id} className={entry.type}>
          <p className="timeline-meta">
            <strong>{entry.author}</strong> <time dateTime={entry.at}>{formatDate(entry.at)}</time>
          </p>
          <p className="prose">{entry.message}</p>
        </li>
      ))}
    </ol>
  );
}
