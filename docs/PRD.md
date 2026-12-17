# ConnectMeet — Product Requirements Document (PRD)

**Version:** 2.0  
**Last Updated:** 2026-12-17  
**Workspace:** `connect_meet` (`client/` + `server/`)

---

## 1. Product Vision & Goals

ConnectMeet is a full-stack, real-time video conferencing web application built with React, Redux Toolkit, Tailwind CSS, Node.js/Express, MongoDB/Mongoose, Socket.IO, and WebRTC.

The goal of this iteration (Stages A–D) is to close all functional, security, and state-synchronization gaps in the existing MVP, add core collaboration capabilities (screen sharing, host controls, live notifications, scheduled meetings, meeting history & analytics, and user profile management), and unify the entire product under a disciplined 2–3 color design system with full **Light & Dark theme** support.

---

## 2. Current Architecture Overview

### 2.1 Backend (`server/`)
- **Runtime & Framework:** Node.js, Express 5 (`src/app.js`, `server.js`), Socket.IO 4 (`src/sockets/socketServer.js`).
- **Database:** MongoDB + Mongoose (`src/config/db.js`).
- **Models (`src/models/`):**
  - `User`: `name`, `email`, `password` (bcrypt hashed).
  - `Meeting`: `meetingId`, `title`, `host`, `status` (`active | scheduled | ended`), `isLocked`, `startedAt`, `endedAt`, `scheduledFor`, `timestamps`.
  - `Participant`: `meeting`, `user`, `role` (`host | participant`), `joinedAt`, `leftAt`, unique `(meeting, user)` index.
  - `Message`: `meeting`, `sender`, `text`, `expiresAt` (TTL index for post-meeting chat retention).
- **Socket Events (`src/sockets/socketEvents.js`):**
  - Room lifecycle: `join-room`, `leave-room`, `existing-users`, `user-joined`, `user-left`, `meeting-ended`, `meeting-lock-changed`.
  - WebRTC signaling: `offer`, `answer`, `ice-candidate`.
  - Media & screen share: `mic-toggle`, `camera-toggle`, `screen-share-started`, `screen-share-stopped`.
  - Chat: `send-message`, `receive-message`, `chat-error`.

### 2.2 Frontend (`client/`)
- **Framework & State:** React 19, Vite, React Router v7, Redux Toolkit (`authSlice`, `meetingSlice`), Axios (`httpClient`), `socket.io-client`.
- **UI System:** Tailwind CSS v4 + Base UI / shadcn components (`src/components/ui/`), Lucide icons, Light/Dark theme provider.
- **Core Routes:**
  - Public: `/` (`Landing`), `/login` (`Login`), `/register` (`Register`).
  - Protected: `/dashboard` (`Dashboard`), `/meeting/:meetingId` (`Meeting`), `/meetings` (`MeetingHistory`), `/profile` (`Profile`).

---

## 3. Feature Requirements by Stage

### Stage A — Core Flow Fixes, Security & Host Controls
1. **Pre-Join Media Handoff:**
   - `PreJoinMeeting` passes `{ isMuted, isCameraOff }` into `MeetingRoom` / `useWebRTC`.
   - `useWebRTC` initializes local audio/video tracks with those exact `enabled` flags and broadcasts the true initial media status in `join-room`.
2. **Meeting Entry Validation & Participant Recording:**
   - Entering `/meeting/:meetingId` (via URL, Dashboard card, or Join form) validates the meeting against the backend (`GET /api/meetings/:meetingId` + `POST /api/meetings/:meetingId/join`).
   - Clear UI error screens for **Meeting Not Found**, **Meeting Ended**, or **Meeting Locked** (with option to return to Dashboard).
   - Host can always re-enter their own active/scheduled meeting; joining a `scheduled` meeting transitions it to `active` when the host starts/joins it.
3. **Socket.IO JWT Authentication:**
   - Client passes `token` in Socket.IO `auth` handshake.
   - Server verifies the JWT in Socket.IO middleware (`io.use(...)`) and binds verified `userId`, `name`, and `email` onto `socket.data.authUser`, preventing identity spoofing.
4. **Host Controls & Real-Time Lifecycle:**
   - **Host Identification:** Display a `Host` badge in `ParticipantPanel` and `VideoTile`.
   - **Lock / Unlock Meeting:** Host can toggle `isLocked` from `MeetingHeader` / `MeetingControls` (`PATCH /api/meetings/:meetingId/lock`), broadcasting `meeting-lock-changed` to all participants.
   - **End Meeting for All:** Host can end the meeting (`DELETE /api/meetings/:meetingId`), which emits `meeting-ended` to the room so all participants cleanly disconnect and transition to `MeetingEndedScreen` with a host-ended message.
   - **Leave Meeting Sync:** Leaving calls `POST /api/meetings/:meetingId/leave` so `leftAt` is accurately persisted in MongoDB.

### Stage B — Screen Sharing, Unread Chat & Live Notifications
1. **WebRTC Screen Sharing:**
   - Control button in `MeetingControls` to start/stop screen sharing via `navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })`.
   - Uses `RTCRtpSender.replaceTrack()` on all active peer connections so screen sharing starts/stops seamlessly without renegotiating new connections.
   - Handles browser native "Stop sharing" button (`videoTrack.onended`) and automatically restores the camera video track (respecting `isCameraOff`).
   - Broadcasts `screen-share-started` and `screen-share-stopped` via Socket.IO (including late-joiner state in `existing-users`).
   - **Spotlight / Presentation Layout:** When any participant (local or remote) shares their screen, `VideoGrid` highlights the shared stream in a primary stage with a participant filmstrip, and shows a clear `"Presenting"` badge with presenter name.
2. **Toast Notifications & System Messages:**
   - Lightweight, theme-aware toast queue inside the meeting room (and app-wide where helpful) for:
     - Participant joined / left
     - Screen share started / stopped
     - Meeting locked / unlocked
     - Meeting ID / link copied
     - Camera / microphone / screen-share permission errors
   - Non-persisted real-time **system event pills** inside `MessageList` (e.g., *"Alex joined the meeting"*).
3. **Unread Chat Message Counter:**
   - Tracks unread `receive-message` events while `ChatPanel` is closed and displays a numeric badge on the Chat button in `MeetingControls`. Resets to `0` when `ChatPanel` opens.

### Stage C — Meeting History, Analytics, Scheduled Meetings & Profile
1. **Scheduled Meetings:**
   - Extend `Meeting` model with `status: "scheduled"` (in addition to `"active"` and `"ended"`) and optional `scheduledFor: Date` + `description: String`.
   - `CreateMeeting` supports **Instant Meeting** or **Schedule for Later** (date/time picker).
   - Scheduled meetings appear in `Dashboard` and `MeetingHistory` with a countdown/scheduled time badge and a `"Start"` / `"Join"` action; joining as host activates the meeting (`startedAt`, `status: "active"`).
2. **Meeting History & Analytics:**
   - Backend `GET /api/meetings` returns meetings where the user is **either host or participant**, enriched with role (`host | participant`), `participantCount`, `durationSeconds`, and `myAttendance` (`joinedAt`, `leftAt`).
   - Backend `GET /api/meetings/:meetingId/analytics` (or enriched `getMeeting` / `getParticipants`) provides full meeting analytics: status, duration, host info, total participants, and per-participant attendance table (`name`, `email`, `role`, `joinedAt`, `leftAt`, `duration`).
   - `MeetingHistory.jsx` provides search by title/ID, status filters (`All`, `Active`, `Scheduled`, `Ended`), role filter (`All`, `Hosted`, `Joined`), and an expandable/modal **Meeting Analytics & Attendance** view.
3. **Profile & Navigation:**
   - `Profile.jsx` displays user avatar, name, email, personal meeting stats (total meetings, hosted, attended), theme preference, and lets the user update their display name (`PATCH /api/auth/me`).
   - Wire Dashboard navbar dropdown (`Profile`, `Meeting History`, `Theme Toggle`, `Logout`) to actual routes and actions.

### Stage D — Design System, 2–3 Color Discipline & Light/Dark Theme Toggle
1. **Color Discipline (Strictly 2 Core Colors + Neutrals):**
   - **Primary Accent:** Indigo (`#4F46E5` light / `#6366F1` dark) for brand identity, primary actions, active states, and focus rings.
   - **Status Accent:** Emerald (`#10B981`) for live/active/connected indicators, and Red (`#EF4444`) strictly for mute/off/destructive/error states.
   - **Neutrals:** Slate scale (`#F8FAFC` / `#FFFFFF` / `#E2E8F0` / `#0F172A` in Light Mode; `#020617` / `#0F172A` / `#1E293B` / `#F8FAFC` in Dark Mode).
   - Remove inconsistent multi-hue gradients (e.g., mixed cyan/violet/amber decorations) so every page feels cohesive.
2. **Light & Dark Theme Toggle:**
   - `ThemeContext` / `ThemeProvider` persisting choice (`light` | `dark`) in `localStorage` (`connectmeet_theme`) and toggling `.dark` on `<html>`.
   - Accessible theme toggle button in `Landing`, `Login`, `Register`, `Dashboard`, `MeetingHistory`, and `Profile` headers (while keeping the active in-call video stage comfortably dark-themed).
3. **Component Consolidation & Polish:**
   - Clean up unused/duplicate components (`MeetingEnded.jsx`, `MeetingLoading.jsx`, `NotFound.jsx`) and ensure consistent typography, spacing, and mobile/tablet responsiveness across all views.

---

## 4. Success Criteria
- Zero regressions in WebRTC peer connections, audio/video toggles, or real-time chat.
- All backend routes and socket events enforce authentication and meeting state rules.
- Frontend builds cleanly (`npm run build`) and passes linting without errors.
- Cohesive Light & Dark themes across all pages using the unified Indigo + Slate + Emerald/Red palette.
