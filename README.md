# PatchTrail

PatchTrail is a small incident tracker for engineering teams, built with the MERN stack.

When something breaks in production, updates often end up scattered across chat threads. It becomes hard to see who is working on what, and what fixed the problem last time. PatchTrail keeps one record per incident, with its severity, status and a timeline of what happened.

![Incident list](docs/screenshots/incident-list.png)

## Features

- Report an incident with a title, affected service, severity, description and start time.
- Move it through a fixed workflow: open → investigating → resolved. A resolved incident can be reopened.
- Explain every status change with a message, which is saved to the timeline.
- Add notes to the timeline at any point.
- Search by title or service, filter by status and severity, and page through results. Filters are stored in the URL, so a view can be shared.
- See active incident counts and the average time to resolve.
- Delete an incident after a confirmation step.

| Incident details | Report form |
| --- | --- |
| ![Incident details](docs/screenshots/incident-details.png) | ![Report form](docs/screenshots/report-form.png) |

## Technologies

| Part | Tools |
| --- | --- |
| Frontend | React 19, React Router, Vite, plain CSS |
| Backend | Node.js, Express 5, Zod for validation |
| Database | MongoDB with Mongoose |
| Tests | Vitest, Supertest, mongodb-memory-server |

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
```

### Quick demo, no database needed

```bash
npm run demo
```

Open http://localhost:5173. This uses a temporary in-memory MongoDB with sample incidents, and the data is lost when you stop it. The first run downloads a MongoDB binary.

### With a real MongoDB

1. Start MongoDB with `docker compose up -d`, or use a local install or a MongoDB Atlas connection string.
2. Copy `server/.env.example` to `server/.env`, and change `MONGODB_URI` if you are not using the default.
3. Optional: run `npm run seed` to add sample incidents to an empty database.
4. Run `npm run dev` and open http://localhost:5173.

### Tests

```bash
npm test
```

The API tests run real requests against an in-memory MongoDB. They cover validation, filtering, paging, the status workflow, two simultaneous updates, notes, deletion and statistics.

**Windows:** if the demo or tests fail with `spawn ... mongod ... ENOENT`, the project folder path is too long. Move the project to a shorter path, or set `MONGOMS_DOWNLOAD_DIR` to a short folder such as `C:\mongo-bin`.

## Architecture

```
React client  →  Express routes  →  validation  →  controllers  →  services  →  MongoDB
```

```
client/src
  api.js          every API call, with one place for error handling
  pages/          one component per screen
  components/     shared UI pieces
  hooks/          remembers the user's name in the browser
server/src
  routes/         URLs and the validation each one needs
  middleware/     request validation and the error handler
  controllers/    turn requests into service calls and responses
  services/       business rules and database queries
  models/         Mongoose schema
  validation/     Zod schemas
server/tests      API tests
```

### Design decisions

- **The timeline is embedded in the incident.** It is always shown with its incident, so one read gets everything, and a status change and its timeline entry are saved together in one atomic update.
- **Status changes check the old status.** The update only matches if the incident still has the status that was just read. If two people act at once, the second gets a `409` instead of overwriting the first.
- **Validation happens on the server.** The client shows the server's message beside each field, so the rules live in one place.
- **Search text is escaped** before it is used in a regular expression, so characters such as `.*` are treated as text.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check the API and database connection |
| GET | `/api/incidents` | List. Accepts `search`, `status`, `severity`, `page`, `limit` |
| POST | `/api/incidents` | Report an incident |
| GET | `/api/incidents/stats` | Counts and average time to resolve |
| GET | `/api/incidents/:id` | One incident with its timeline |
| PATCH | `/api/incidents/:id/status` | Change status, with a message |
| POST | `/api/incidents/:id/notes` | Add a note |
| DELETE | `/api/incidents/:id` | Delete an incident |

Errors always look like `{ "error": { "message": "...", "details": { "field": "..." } } }`. `details` appears only for validation errors.

## Known limitations

- There are no user accounts. People type their name, and anyone who can reach the app can edit or delete incidents.
- An incident's title, description, service and severity cannot be edited after it is reported.
- The list does not update live; reload to see other people's changes.
- Search scans all incidents, which is fine for thousands but would need a text index beyond that.
- The frontend has been tested by hand. Only the API has automated tests.

## AI development experience

The first version of this project was built with Claude Code. Code0 was then used for the tasks below.

<!-- TODO before submitting: complete each task in Code0, then replace the TODO lines with what really happened. -->

### 1. TODO: task name

- **What I asked Code0:** TODO
- **How it helped:** TODO
- **What I checked myself:** TODO
- **Outcome:** TODO (link the commit)

### 2. TODO: task name

- **What I asked Code0:** TODO
- **How it helped:** TODO
- **What I checked myself:** TODO
- **Outcome:** TODO (link the commit)

### 3. TODO: task name

- **What I asked Code0:** TODO
- **How it helped:** TODO
- **What I checked myself:** TODO
- **Outcome:** TODO (link the commit)
