const SOCKET_EVENTS = {
  // =====================================================
  // SOCKET CONNECTION
  // =====================================================
  CONNECTION: "connection",
  DISCONNECT: "disconnect",
  // =====================================================
  // MEETING
  // =====================================================
  JOIN_ROOM: "join-room",
  LEAVE_ROOM: "leave-room",
  EXISTING_USERS: "existing-users",
  USER_JOINED: "user-joined",
  USER_LEFT: "user-left",
  MEETING_ENDED: "meeting-ended",
  MEETING_LOCK_CHANGED: "meeting-lock-changed",
  MEETING_ERROR: "meeting-error",
  // =====================================================
  // WEBRTC SIGNALING
  // =====================================================
  OFFER: "offer",
  ANSWER: "answer",
  ICE_CANDIDATE: "ice-candidate",
  // =====================================================
  // CHAT
  // =====================================================
  SEND_MESSAGE: "send-message",
  RECEIVE_MESSAGE: "receive-message",
  CHAT_ERROR: "chat-error",
  // =====================================================
  // MEDIA CONTROLS
  // =====================================================
  CAMERA_TOGGLE: "camera-toggle",
  MIC_TOGGLE: "mic-toggle",
  // =====================================================
  // SCREEN SHARING
  // =====================================================
  SCREEN_SHARE_STARTED: "screen-share-started",
  SCREEN_SHARE_STOPPED: "screen-share-stopped",
  // =====================================================
  // COLLABORATION & HOST MODERATION
  // =====================================================
  HAND_RAISE_TOGGLE: "hand-raise-toggle",
  MEETING_REACTION: "meeting-reaction",
  HOST_MUTE_PARTICIPANT: "host-mute-participant",
  HOST_MUTE_ALL: "host-mute-all",
  HOST_REMOVE_PARTICIPANT: "host-remove-participant",
  FORCE_MUTED: "force-muted",
  PARTICIPANT_REMOVED: "participant-removed",
};

module.exports = SOCKET_EVENTS;
