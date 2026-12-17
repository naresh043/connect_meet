export const getRemoteCameraStatus = (
  participant,
  stream
) => {
  if (
    typeof participant?.isCameraOff ===
    "boolean"
  ) {
    return participant.isCameraOff;
  }

  if (
    typeof participant?.cameraOff ===
    "boolean"
  ) {
    return participant.cameraOff;
  }

  if (
    typeof participant?.isVideoOff ===
    "boolean"
  ) {
    return participant.isVideoOff;
  }

  if (
    typeof participant?.videoOff ===
    "boolean"
  ) {
    return participant.videoOff;
  }

  if (!stream) {
    return true;
  }

  return false;
};

export const getRemoteMicStatus = (
  participant,
  stream
) => {
  if (
    typeof participant?.isMuted ===
    "boolean"
  ) {
    return participant.isMuted;
  }

  if (
    typeof participant?.muted ===
    "boolean"
  ) {
    return participant.muted;
  }

  if (
    typeof participant?.micOff ===
    "boolean"
  ) {
    return participant.micOff;
  }

  if (
    typeof participant?.isMicOff ===
    "boolean"
  ) {
    return participant.isMicOff;
  }

  const audioTracks =
    stream?.getAudioTracks?.() || [];

  if (audioTracks.length === 0) {
    return true;
  }

  return audioTracks.every(
    (track) => !track.enabled
  );
};

export const formatDuration = (totalSeconds = 0) => {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  }

  return `${secs}s`;
};

export const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};