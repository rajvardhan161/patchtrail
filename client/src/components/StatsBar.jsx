import { formatMinutes } from '../format.js';

export function StatsBar({ stats }) {
  const items = [
    ['Open', stats?.byStatus.open],
    ['Investigating', stats?.byStatus.investigating],
    ['Active critical', stats?.activeBySeverity.critical],
    [
      'Average time to resolve',
      stats && (stats.averageResolutionMinutes === null ? 'No data' : formatMinutes(stats.averageResolutionMinutes)),
    ],
  ];
  return (
    <dl className="stats">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}
