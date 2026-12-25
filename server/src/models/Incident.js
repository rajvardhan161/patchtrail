import mongoose from 'mongoose';
import { SEVERITIES, STATUSES } from '../constants.js';

const timelineEntrySchema = new mongoose.Schema({
  type: { type: String, enum: ['created', 'status', 'note'], required: true },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  author: { type: String, required: true, trim: true, maxlength: 60 },
  at: { type: Date, default: Date.now },
});

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    service: { type: String, required: true, trim: true, maxlength: 60 },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: STATUSES, default: 'open' },
    reportedBy: { type: String, required: true, trim: true, maxlength: 60 },
    startedAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
    // The timeline is always read with its incident, so it is embedded.
    timeline: [timelineEntrySchema],
  },
  { timestamps: true },
);

incidentSchema.index({ status: 1, startedAt: -1 });

export const Incident = mongoose.model('Incident', incidentSchema);
