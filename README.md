# ConnectMeet

ConnectMeet is a full-stack real-time video conferencing web application built with React 19, Vite, Tailwind CSS v4, Redux Toolkit, Node.js, Express 5, MongoDB/Mongoose, Socket.IO, and WebRTC.

## Architecture

```mermaid
flowchart LR
  Client["React 19 + Vite Client\n(Redux Toolkit, Tailwind v4, WebRTC)"]
  API["Express 5 REST API\n(/api/auth, /api/meetings, /api/health)"]
  Socket["Socket.IO 4 Server\n(JWT Auth, Rooms, Signaling, Chat, Reactions)"]
  DB[("MongoDB\n(Users, Meetings, Participants, Messages)")]
  Peers["WebRTC Mesh Peers\n(Audio, Video, Screen Share)"]

  Client -->|"HTTPS / JSON + JWT"| API
  Client -->|"WSS / Polling + JWT"| Socket
  Client <-->|"DTLS / SRTP + STUN"| Peers
  API --> DB
  Socket --> DB
```

## Key Features

- **Authentication & Profile**: JWT registration, login, normalized email validation, rate-limited auth endpoints, and profile updates (`PATCH /api/auth/me`).
- **Meetings & Scheduling**: Instant and scheduled meetings (`scheduled` → `active` → `ended`), meeting lock/unlock, host-ended broadcast, and attendance/duration analytics.
- **WebRTC Video, Audio & Screen Sharing**: Pre-join mic/camera preview with device selection, in-call mic/camera switching (`replaceTrack`), screen sharing with spotlight layout, and tile pinning.
- **Live Collaboration & Host Moderation**: Raise/lower hand indicators, throttled live emoji reactions (`👍`, `👏`, `❤️`, `🎉`, `😂`, `😮`), keyboard shortcuts (`M`, `V`, `H`, `C`, `P`), and server-verified host Mute / Mute All / Remove Participant controls.
- **Persistent Real-Time Chat**: Socket.IO messaging with MongoDB persistence, cursor pagination, TTL retention, unread badge counter, and live system event pills.
- **Unified Light & Dark Theme**: Tailwind CSS v4 `.dark` variant, pre-paint sync in `index.html`, and `localStorage("connectmeet_theme")` persistence across routes and meeting panels.
- **Production Hardening**: Security headers, rate limiting, `GET /api/health`, graceful shutdown, route-based code splitting (`React.lazy`), and global `ErrorBoundary`.

## Local Development

### 1. Server (`server/`)

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Required environment variables (`server/.env`):
- `PORT` (default `5000`)
- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL` (comma-separated origins, e.g. `http://localhost:5173`)
- `CHAT_RETENTION_DAYS` (default `30`)

### 2. Client (`client/`)

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Required environment variables (`client/.env`):
- `VITE_API_URL` (e.g. `http://localhost:5000/api`)
- `VITE_SOCKET_URL` (e.g. `http://localhost:5000`)

## Testing & Verification

```bash
# Server unit + HTTP integration + socket event parity tests
cd server && npm test

# Client unit tests, ESLint, and production build
cd client && npm test && npm run lint && npm run build
```

## Docker Deployment

```bash
docker compose up --build -d
```

- Client served via Nginx on `http://localhost:5173` (with SPA fallback in `client/nginx.conf`).
- API & Socket.IO server on `http://localhost:5000` with `/api/health` healthcheck.
- MongoDB 7 with persistent `mongo_data` volume.
