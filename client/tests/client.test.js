import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  formatDateTime,
  formatDuration,
  getRemoteCameraStatus,
  getRemoteMicStatus,
} from "../src/utils/meetingUtils.js";
import SOCKET_EVENTS from "../src/socket/socketEvents.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("formatDuration formats seconds, minutes, and hours", () => {
  assert.equal(formatDuration(0), "0s");
  assert.equal(formatDuration(45), "45s");
  assert.equal(formatDuration(125), "2m 5s");
  assert.equal(formatDuration(3665), "1h 1m");
  assert.equal(formatDuration(-10), "0s");
});

test("formatDateTime handles invalid and valid dates", () => {
  assert.equal(formatDateTime(null), "—");
  assert.equal(formatDateTime("not-a-date"), "—");
  const formatted = formatDateTime("2026-12-18T10:30:00.000Z");
  assert.notEqual(formatted, "—");
});

test("getRemoteCameraStatus and getRemoteMicStatus evaluate participant flags and tracks", () => {
  assert.equal(getRemoteCameraStatus({ isCameraOff: true }, null), true);
  assert.equal(getRemoteCameraStatus({ isCameraOff: false }, null), false);
  assert.equal(getRemoteCameraStatus({}, null), true);
  assert.equal(getRemoteCameraStatus({}, { id: "stream" }), false);

  assert.equal(getRemoteMicStatus({ isMuted: true }, null), true);
  assert.equal(getRemoteMicStatus({ isMuted: false }, null), false);
  assert.equal(
    getRemoteMicStatus({}, { getAudioTracks: () => [{ enabled: true }] }),
    false,
  );
  assert.equal(
    getRemoteMicStatus({}, { getAudioTracks: () => [{ enabled: false }] }),
    true,
  );
});

test("SOCKET_EVENTS includes collaboration and host moderation events", () => {
  assert.equal(SOCKET_EVENTS.HAND_RAISE_TOGGLE, "hand-raise-toggle");
  assert.equal(SOCKET_EVENTS.MEETING_REACTION, "meeting-reaction");
  assert.equal(SOCKET_EVENTS.HOST_MUTE_PARTICIPANT, "host-mute-participant");
  assert.equal(SOCKET_EVENTS.HOST_MUTE_ALL, "host-mute-all");
  assert.equal(SOCKET_EVENTS.HOST_REMOVE_PARTICIPANT, "host-remove-participant");
  assert.equal(SOCKET_EVENTS.FORCE_MUTED, "force-muted");
  assert.equal(SOCKET_EVENTS.PARTICIPANT_REMOVED, "participant-removed");
});

test("Tailwind CSS v4 dark variant and pre-paint theme script are configured", () => {
  const appCss = fs.readFileSync(
    path.resolve(__dirname, "../src/App.css"),
    "utf8",
  );
  const indexHtml = fs.readFileSync(
    path.resolve(__dirname, "../index.html"),
    "utf8",
  );

  assert.match(appCss, /@import\s+"tailwindcss";/);
  assert.match(appCss, /@custom-variant\s+dark\s+\(&:where\(\.dark,\s*\.dark\s*\*\)\);/);
  assert.match(appCss, /:root\s*\{/);
  assert.match(appCss, /\.dark\s*\{/);
  assert.match(indexHtml, /connectmeet_theme/);
});
