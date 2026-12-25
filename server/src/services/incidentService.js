import { Incident } from '../models/Incident.js';
import { ApiError } from '../errors.js';
import { SEVERITIES, STATUSES, TRANSITIONS } from '../constants.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function createIncident(data) {
  return Incident.create({
    ...data,
    timeline: [{ type: 'created', message: 'Incident reported', author: data.reportedBy }],
  });
}

export async function listIncidents({ status, severity, search, page, limit }) {
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { service: pattern }];
  }

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline -description')
      .sort({ startedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
  ]);

  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export async function getIncident(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw new ApiError(404, 'Incident not found');
  return incident;
}

export async function changeStatus(id, { status, message, author }) {
  const current = await getIncident(id);
  if (!TRANSITIONS[current.status].includes(status)) {
    throw new ApiError(409, `An incident cannot move from ${current.status} to ${status}`);
  }

  // Matching on the old status makes the update safe if two people act at once:
  // only the first request finds the document, the second gets a 409.
  const updated = await Incident.findOneAndUpdate(
    { _id: id, status: current.status },
    {
      $set: { status, resolvedAt: status === 'resolved' ? new Date() : null },
      $push: {
        timeline: { type: 'status', message: `${current.status} → ${status}: ${message}`, author },
      },
    },
    { returnDocument: 'after' },
  );
  if (!updated) {
    throw new ApiError(409, 'Someone else just updated this incident. Reload and try again.');
  }
  return updated;
}

export async function addNote(id, { message, author }) {
  const updated = await Incident.findByIdAndUpdate(
    id,
    { $push: { timeline: { type: 'note', message, author } } },
    { returnDocument: 'after' },
  );
  if (!updated) throw new ApiError(404, 'Incident not found');
  return updated;
}

export async function deleteIncident(id) {
  const deleted = await Incident.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, 'Incident not found');
}

export async function getStats() {
  const [result] = await Incident.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        activeBySeverity: [
          { $match: { status: { $ne: 'resolved' } } },
          { $group: { _id: '$severity', count: { $sum: 1 } } },
        ],
        resolution: [
          { $match: { status: 'resolved' } },
          { $group: { _id: null, averageMs: { $avg: { $subtract: ['$resolvedAt', '$startedAt'] } } } },
        ],
      },
    },
  ]);

  // Groups with no incidents are missing from the result, so fill in zeros.
  const toCounts = (keys, groups) =>
    Object.fromEntries(keys.map((key) => [key, groups.find((g) => g._id === key)?.count ?? 0]));

  const averageMs = result.resolution[0]?.averageMs;
  return {
    byStatus: toCounts(STATUSES, result.byStatus),
    activeBySeverity: toCounts(SEVERITIES, result.activeBySeverity),
    averageResolutionMinutes: averageMs == null ? null : Math.round(averageMs / 60_000),
  };
}
