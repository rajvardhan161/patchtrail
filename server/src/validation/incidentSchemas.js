import { z } from 'zod';
import { SEVERITIES, STATUSES } from '../constants.js';

const text = (label, min, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const author = text('Your name', 1, 60);

export const idParams = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid incident id'),
});

export const createIncident = z.object({
  title: text('Title', 5, 120),
  description: text('Description', 10, 2000),
  service: text('Service', 1, 60),
  severity: z.enum(SEVERITIES, { error: 'Choose a valid severity' }),
  reportedBy: author,
  startedAt: z.coerce
    .date({ error: 'Start time is not a valid date' })
    .refine((date) => date <= new Date(), 'Start time cannot be in the future')
    .optional(),
});

export const listIncidents = z.object({
  status: z.enum(STATUSES, { error: 'Unknown status' }).optional(),
  severity: z.enum(SEVERITIES, { error: 'Unknown severity' }).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const changeStatus = z.object({
  status: z.enum(STATUSES, { error: 'Unknown status' }),
  message: text('Message', 5, 1000),
  author,
});

export const addNote = z.object({
  message: text('Note', 1, 1000),
  author,
});
