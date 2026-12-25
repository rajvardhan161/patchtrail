import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { Incident } from '../src/models/Incident.js';
import { insertSampleData } from '../src/scripts/sampleData.js';

const api = request(app);
let mongo;

const validIncident = {
  title: 'Login page returns 500',
  description: 'Every login attempt fails with a server error.',
  service: 'auth',
  severity: 'high',
  reportedBy: 'Asha',
};

const report = async (overrides) =>
  (await api.post('/api/incidents').send({ ...validIncident, ...overrides }).expect(201)).body;

const move = (id, status) =>
  api.patch(`/api/incidents/${id}/status`).send({ status, message: 'Changing the status', author: 'Rohan' });

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});
beforeEach(() => Incident.deleteMany({}));
afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe('creating incidents', () => {
  it('saves the incident with its first timeline entry', async () => {
    const created = await report();
    expect(created).toMatchObject({ status: 'open', resolvedAt: null });

    const stored = await Incident.findById(created._id);
    expect(stored.title).toBe(validIncident.title);
    expect(stored.timeline).toHaveLength(1);
    expect(stored.timeline[0].type).toBe('created');
  });

  it('returns a message for each invalid field and saves nothing', async () => {
    const res = await api.post('/api/incidents').send({ title: 'Hi', severity: 'urgent' }).expect(400);
    expect(Object.keys(res.body.error.details).sort()).toEqual([
      'description', 'reportedBy', 'service', 'severity', 'title',
    ]);
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('rejects a start time in the future', async () => {
    const startedAt = new Date(Date.now() + 3_600_000).toISOString();
    const res = await api.post('/api/incidents').send({ ...validIncident, startedAt }).expect(400);
    expect(res.body.error.details.startedAt).toMatch(/future/);
  });

  it('does not let the client set the status directly', async () => {
    expect((await report({ status: 'resolved' })).status).toBe('open');
  });

  it('rejects malformed JSON', async () => {
    await api.post('/api/incidents').type('json').send('{"title":').expect(400);
  });
});

describe('listing incidents', () => {
  it('filters by severity and searches title and service', async () => {
    await report();
    await report({ title: 'Slow image loading', service: 'cdn', severity: 'low' });

    const low = await api.get('/api/incidents?severity=low').expect(200);
    expect(low.body.items.map((i) => i.service)).toEqual(['cdn']);

    const found = await api.get('/api/incidents?search=LOGIN').expect(200);
    expect(found.body.total).toBe(1);
  });

  it('treats special characters in a search as plain text', async () => {
    await report();
    const res = await api.get('/api/incidents').query({ search: '.*(' }).expect(200);
    expect(res.body.total).toBe(0);
  });

  it('splits results into pages', async () => {
    for (let i = 0; i < 3; i += 1) await report({ title: `Incident number ${i}` });
    const res = await api.get('/api/incidents?limit=2&page=2').expect(200);
    expect(res.body).toMatchObject({ total: 3, page: 2, pages: 2 });
    expect(res.body.items).toHaveLength(1);
  });

  it('rejects unknown filter values and ignores query operators', async () => {
    await api.get('/api/incidents?status=closed').expect(400);
    await api.get('/api/incidents?status[$ne]=open').expect(200);
  });
});

describe('status workflow', () => {
  it('resolves an incident and can reopen it', async () => {
    const { _id } = await report();
    await move(_id, 'investigating').expect(200);

    const resolved = await move(_id, 'resolved').expect(200);
    expect(resolved.body.resolvedAt).not.toBeNull();
    expect(resolved.body.timeline).toHaveLength(3);

    const reopened = await move(_id, 'investigating').expect(200);
    expect(reopened.body.resolvedAt).toBeNull();
  });

  it('rejects a move the workflow does not allow', async () => {
    const { _id } = await report();
    await move(_id, 'resolved').expect(200);
    await move(_id, 'open').expect(409);
  });

  it('accepts only one of two simultaneous identical moves', async () => {
    const { _id } = await report();
    const results = await Promise.all([move(_id, 'investigating'), move(_id, 'investigating')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await Incident.findById(_id)).timeline).toHaveLength(2);
  });

  it('requires a message', async () => {
    const { _id } = await report();
    await api.patch(`/api/incidents/${_id}/status`).send({ status: 'resolved', author: 'Rohan' }).expect(400);
  });
});

describe('notes and deletion', () => {
  it('adds a note to the timeline', async () => {
    const { _id } = await report();
    const res = await api
      .post(`/api/incidents/${_id}/notes`)
      .send({ message: 'Rolled back the deploy', author: 'Meera' })
      .expect(201);
    expect(res.body.timeline.at(-1)).toMatchObject({ type: 'note', author: 'Meera' });
  });

  it('deletes an incident', async () => {
    const { _id } = await report();
    await api.delete(`/api/incidents/${_id}`).expect(204);
    await api.get(`/api/incidents/${_id}`).expect(404);
  });

  it('separates malformed ids from missing incidents', async () => {
    await api.get('/api/incidents/not-an-id').expect(400);
    await api.get('/api/incidents/64b7f0c2a1b2c3d4e5f60718').expect(404);
  });
});

describe('stats', () => {
  it('returns zeros and no average when there is no data', async () => {
    const res = await api.get('/api/incidents/stats').expect(200);
    expect(res.body.byStatus).toEqual({ open: 0, investigating: 0, resolved: 0 });
    expect(res.body.averageResolutionMinutes).toBeNull();
  });

  it('counts incidents and averages the resolution time', async () => {
    await insertSampleData();
    const res = await api.get('/api/incidents/stats').expect(200);
    expect(res.body.byStatus).toEqual({ open: 1, investigating: 1, resolved: 2 });
    expect(res.body.activeBySeverity).toEqual({ critical: 1, high: 1, medium: 0, low: 0 });
    expect(res.body.averageResolutionMinutes).toBe(75); // (120 + 30) / 2
  });
});
