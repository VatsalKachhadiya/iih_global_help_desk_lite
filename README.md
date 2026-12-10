# HelpDesk Lite

A responsive support ticket tracker for employees, support agents, and administrators. React uses RTK Query for REST data and Socket.IO for live invalidation; Express enforces all access rules against MongoDB.

## Features

- Employee signup, cookie-based JWT login/logout, protected routes, current profile, and CSRF protection.
- Ticket creation, title search, status and priority filters, pagination, comments, assignment, status changes, and owner-only deletion of open tickets.
- Admin user search, role changes, self-demotion protection, and last-admin protection.
- Live ticket and role notifications with server-controlled rooms; employees receive only events for their own tickets.
- Responsive mobile cards and desktop tables, loading and error states, form validation, confirmation dialogs, and toast feedback.
- Light and dark themes, Motion transitions, optimized local illustrations, and Recharts analytics from role-scoped data.

## Stack and architecture

React 19, Vite, TypeScript, Tailwind CSS, Motion for React, Recharts, Redux Toolkit and RTK Query, React Router, React Hook Form, Zod, React Hot Toast, Socket.IO Client, and Lucide React. The API uses Node.js, Express, TypeScript, Mongoose, MongoDB Atlas, JWT, bcrypt, Zod, Socket.IO, Helmet, CORS, express-rate-limit, cookie-parser, and Pino. Docker Compose runs the built frontend behind Nginx and the compiled backend. Vitest and Supertest cover behavior.

The backend is a modular monolith: routes → middleware → controllers → services → Mongoose models → MongoDB. Ticket and user services decide permissions; controllers validate input and format responses. The frontend uses feature pages, shared components, an RTK Query API layer, and one authenticated Socket.IO connection.

```text
helpdesk-lite/
├── backend/
│   ├── src/{config,constants,modules,middleware,socket,scripts,types,utils}
│   ├── tests/
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/{app,assets,components,pages,providers,services,types,utils}
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
├── UI_UPGRADE_PLAN.md
└── README.md
```

## Permissions

| Action | Employee | Agent | Admin |
| --- | --- | --- | --- |
| Create tickets | Yes | Yes | Yes |
| View, search, comment | Own tickets | All tickets | All tickets |
| Assign to self, change status | No | Yes | Yes |
| Delete an open ticket | Own only | Own only | Own only |
| View users, change roles | No | No | Yes |

New signups always receive the `employee` role. Admins cannot demote themselves. Role changes are serialized in the single backend process to protect the last admin.

## Local setup

Prerequisites: Node.js 22+, npm 10+, and access to a MongoDB Atlas cluster. The cluster user needs access to the `helpdesk_lite` database; allow the machine's IP in Atlas network access.

1. In this directory, run `npm ci`.
2. Copy `backend/.env.example` to `backend/.env`. Set `MONGODB_URI` to the real Atlas URI, set a random `JWT_SECRET` of at least 32 characters, and set `SEED_PASSWORD` if seeding. The database name in the URI should be `helpdesk_lite`.
3. From the `helpdesk-lite` directory, start each app in a separate terminal:

   **Terminal 1 — backend** (`http://localhost:5000`)

   ```bash
   npm run dev -w backend
   ```

   **Terminal 2 — frontend** (`http://localhost:5173`)

   ```bash
   npm run dev -w frontend
   ```

4. Open `http://localhost:5173`.

The backend reads `backend/.env` when started from the backend workspace through npm. Do not commit this file. For local HTTP, keep `COOKIE_SECURE=false` and `CLIENT_URL=http://localhost:5173`.

If startup reports `DB_AUTH_FAILED`, replace the `USERNAME` and `PASSWORD` template values in `MONGODB_URI` with an **Atlas Database Access user** and its password. The application's `users` collection contains HelpDesk accounts and does not authenticate the backend to Atlas. Percent-encode reserved characters in a password used inside a URI. See [MongoDB's Atlas connection troubleshooting guide](https://www.mongodb.com/docs/atlas/troubleshoot-connection/).

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NODE_ENV`, `PORT` | Runtime mode and API port (default 5000). |
| `MONGODB_URI` | Private Atlas connection string for `helpdesk_lite`. |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Signing secret and lifetime such as `1h`. |
| `CLIENT_URL` | Exact browser origin allowed by CORS, CSRF, and sockets. |
| `BCRYPT_SALT_ROUNDS` | Password hash cost, minimum 10. |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | General API limit, default 200 per 15 minutes. |
| `SEED_PASSWORD` | Password for newly created demo accounts. |
| `COOKIE_SECURE` | Set `true` when the browser uses HTTPS. |
| `TRUST_PROXY` | Number of trusted reverse proxy hops; use 1 behind Nginx. |
| `SOCKET_RATE_LIMIT_MAX`, `SOCKET_RATE_LIMIT_WINDOW_MS` | Connection attempt limit per IP. |

Startup validates required variables. Passwords, JWTs, and the Atlas URI stay on the backend. Rate-limit stores and admin role-change serialization are process-local; distributed deployments need Redis-backed coordination and a Socket.IO adapter.

## Demo users

Set `SEED_PASSWORD` in `backend/.env`, then run `npm run seed -w backend`. The script creates missing users and never overwrites existing accounts:

| Email | Role |
| --- | --- |
| `admin@example.com` | admin |
| `agent@example.com` | agent |
| `employee1@example.com` | employee |
| `employee2@example.com` | employee |

For Docker, run `docker compose run --rm backend node backend/dist/scripts/seed.js` after building the images. Avoid using a shared demo password in a public deployment.

## Docker Compose

Copy and fill `backend/.env` first. Run `docker compose up --build -d` and open `http://localhost:8080`. Nginx serves the React build, falls back to `index.html` for client routes, and proxies `/api/` and `/socket.io/` to the internal backend. Compose sets `CLIENT_URL=http://localhost:8080`, `TRUST_PROXY=1`, and `COOKIE_SECURE=false` by default. For HTTPS behind an external proxy, set `CLIENT_URL` to the public HTTPS origin and `COOKIE_SECURE=true` in the shell or a Compose environment file before startup. Atlas runs outside Compose; no MongoDB container or credentials are baked into images.

## API

Import [`HelpDesk-Lite.postman_collection.json`](HelpDesk-Lite.postman_collection.json) into Postman to try the API. Run **Auth → Get CSRF Token** before mutations, then sign up or log in. Keep Postman cookies enabled and set password variables in a private Postman environment.

All endpoints use `/api/v1`. Success responses are `{ "success": true, "message": "...", "data": ... }`; errors use `{ "success": false, "message": "...", "code": "..." }`. List data is `{ items, total, page, limit, totalPages }`. Cookie-authenticated mutations require an `x-csrf-token` header whose value comes from `GET /auth/csrf`; the browser client handles this automatically.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/auth/csrf` | Initialize CSRF token. |
| POST | `/auth/signup`, `/auth/login`, `/auth/logout` | Account session actions. |
| GET | `/auth/me` | Current user. |
| POST, GET | `/tickets` | Create and list tickets. |
| GET | `/tickets/stats` | Role-scoped status, priority, and recent-ticket counts for charts. |
| GET, DELETE | `/tickets/:id` | Read or delete a ticket. |
| PATCH | `/tickets/:id/status`, `/tickets/:id/assign` | Staff actions. |
| POST | `/tickets/:id/comments` | Add a comment. |
| GET | `/users` | Admin user list. |
| GET | `/users/stats` | Admin-only role counts. |
| PATCH | `/users/:id/role` | Admin role change. |
| GET | `/health` | API and database health. |

Ticket list query parameters: `search`, `status`, `priority`, `page`, and `limit` (maximum 100). User list accepts `search`, `role`, `page`, and `limit`. Results are newest first. Search input is bounded and escaped before regex use.

## Real-time events

Socket.IO shares the backend HTTP server and authenticates the JWT cookie. `ticket:created`, `ticket:updated`, `ticket:assigned`, `ticket:deleted`, and `comment:added` carry a ticket ID and actor ID to the ticket owner and staff room. `user:role_updated` goes only to the affected user. The frontend invalidates relevant RTK Query caches, refetches on reconnect, and suppresses toasts for its own mutations. Socket connections expire with the JWT and are disconnected on logout.

## Checks

Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build`. Backend tests use `mongodb-memory-server` with an isolated temporary database; they do not connect to Atlas. Run `npm run test:e2e` with a local Google Chrome binary at `/usr/bin/google-chrome` for browser workflows and viewport checks. Docker validation: `docker compose config`; startup: `docker compose up --build -d` followed by `docker compose ps` and the browser URL.

Verified in this workspace: 11 backend integration tests, 2 frontend tests, browser workflows and overflow checks from 375px through 1920px, TypeScript, ESLint, and both production builds. `npm audit` reported zero findings. The browser test uses a temporary isolated database and checks analytics, theme persistence, dialogs, a role change, and a status update across independent sessions.

## Current limitations

Atlas startup and seeding need a real `backend/.env`. Docker startup and health checks require Docker, which is absent from this workspace. Compose YAML was parsed but `docker compose config` could not run. The app has no password reset or email delivery because these were outside the requested feature set. Rate limiting and sockets are designed for one backend instance.
