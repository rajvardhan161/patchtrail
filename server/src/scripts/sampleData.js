import { Incident } from '../models/Incident.js';

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000);

/** Builds one incident; `steps` are [type, minutesAgo, author, message]. */
function sample({ started, steps = [], ...fields }) {
  const last = steps.at(-1);
  return {
    ...fields,
    startedAt: minutesAgo(started),
    resolvedAt: fields.status === 'resolved' ? minutesAgo(last[1]) : null,
    timeline: [
      { type: 'created', at: minutesAgo(started), author: fields.reportedBy, message: 'Incident reported' },
      ...steps.map(([type, ago, author, message]) => ({ type, at: minutesAgo(ago), author, message })),
    ],
  };
}

export async function insertSampleData() {
  await Incident.insertMany([
    sample({
      title: 'Checkout requests timing out',
      description: 'About 30% of checkout requests fail with a 504 after the latest payments deploy.',
      service: 'payments-api', severity: 'critical', status: 'investigating', reportedBy: 'Asha', started: 48,
      steps: [
        ['status', 41, 'Rohan', 'open → investigating: Looking at the database connection pool'],
        ['note', 25, 'Rohan', 'Pool is exhausted. The new release opens a connection per request.'],
      ],
    }),
    sample({
      title: 'Password reset emails delayed',
      description: 'Users report waiting over 20 minutes for reset emails. The queue is growing.',
      service: 'notifications', severity: 'high', status: 'open', reportedBy: 'Meera', started: 95,
    }),
    sample({
      title: 'Search results missing new products',
      description: 'Products added since yesterday do not appear in search. The nightly index job failed.',
      service: 'search', severity: 'medium', status: 'resolved', reportedBy: 'Dev', started: 1500,
      steps: [
        ['status', 1460, 'Asha', 'open → investigating: Checking the index job logs'],
        ['status', 1380, 'Asha', 'investigating → resolved: Disk was full. Cleared old snapshots and re-ran the job'],
      ],
    }),
    sample({
      title: 'Expired TLS certificate on staging',
      description: 'Browsers show a security warning on staging because the certificate was not renewed.',
      service: 'web-gateway', severity: 'low', status: 'resolved', reportedBy: 'Rohan', started: 4300,
      steps: [['status', 4270, 'Rohan', 'open → resolved: Renewed the certificate and enabled auto-renewal']],
    }),
  ]);
}
