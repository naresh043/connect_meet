import { memo, useCallback, useMemo } from "react";
import { Check, Copy, MonitorUp, Pin, Users } from "lucide-react";

import VideoTile from "./VideoTile";
import useClipboard from "../../hooks/useClipboard";
import { useToast } from "../../context/toastContextValue";

const GRID_CLASSES = {
  1: "grid-cols-1 max-w-5xl",
  2: "grid-cols-1 md:grid-cols-2 max-w-6xl",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 max-w-6xl",
  default: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
};

const VideoGrid = ({
  currentUser,
  localStream,
  remoteStreams,
  remoteUsers,
  isMuted,
  isCameraOff,
  isScreenSharing = false,
  isHandRaised = false,
  isHost = false,
  meetingId,
  pinnedTileKey = null,
  onTogglePin,
}) => {
  const { isCopied, copy } = useClipboard();
  const { showToast } = useToast();

  const remoteParticipants = useMemo(
    () => Object.entries(remoteUsers || {}),
    [remoteUsers],
  );

  const remoteCount = remoteParticipants.length;
  const totalParticipants = remoteCount + 1;

  // Detect active presenter (local or first remote sharing screen)
  const presenter = useMemo(() => {
    if (isScreenSharing && localStream) {
      return {
        type: "local",
        key: "local",
        stream: localStream,
        name: currentUser?.name || "You",
        isLocal: true,
        isHost,
        isCameraOff,
        isMuted,
        isScreenSharing: true,
      };
    }

    const remotePresenter = remoteParticipants.find(
      ([, user]) => Boolean(user?.isScreenSharing),
    );

    if (remotePresenter) {
      const [socketId, participant] = remotePresenter;
      return {
        type: "remote",
        key: socketId,
        stream: remoteStreams?.[socketId],
        name: participant?.name || "Participant",
        isLocal: false,
        isHost: Boolean(participant?.isHost),
        isCameraOff: Boolean(participant?.isCameraOff),
        isMuted: Boolean(participant?.isMuted),
        isHandRaised: Boolean(participant?.isHandRaised),
        isScreenSharing: true,
      };
    }

    return null;
  }, [
    isScreenSharing,
    localStream,
    currentUser?.name,
    isHost,
    isCameraOff,
    isMuted,
    remoteParticipants,
    remoteStreams,
  ]);

  const pinnedParticipant = useMemo(() => {
    if (presenter || !pinnedTileKey) return null;

    if (pinnedTileKey === "local" && localStream) {
      return {
        key: "local",
        isLocal: true,
        stream: localStream,
        name: currentUser?.name || "You",
        isHost,
        isCameraOff,
        isMuted,
        isHandRaised,
      };
    }

    const remoteMatch = remoteParticipants.find(
      ([socketId]) => socketId === pinnedTileKey,
    );

    if (remoteMatch) {
      const [socketId, participant] = remoteMatch;
      return {
        key: socketId,
        isLocal: false,
        stream: remoteStreams?.[socketId],
        name: participant?.name || "Participant",
        isHost: Boolean(participant?.isHost),
        isCameraOff: Boolean(participant?.isCameraOff),
        isMuted: Boolean(participant?.isMuted),
        isHandRaised: Boolean(participant?.isHandRaised),
      };
    }

    return null;
  }, [
    presenter,
    pinnedTileKey,
    localStream,
    currentUser?.name,
    isHost,
    isCameraOff,
    isMuted,
    isHandRaised,
    remoteParticipants,
    remoteStreams,
  ]);

  const spotlightTile = presenter || pinnedParticipant;

  const gridClass = useMemo(() => {
    return GRID_CLASSES[totalParticipants] || GRID_CLASSES.default;
  }, [totalParticipants]);

  const copyMeetingId = useCallback(async () => {
    if (!meetingId) return;
    const ok = await copy(meetingId, "grid-id");
    if (ok) {
      showToast({
        type: "success",
        title: "Meeting ID copied",
        description: meetingId,
      });
    }
  }, [meetingId, copy, showToast]);

  return (
    <main className="w-full px-3 pb-32 pt-4 sm:px-5 sm:pb-32 sm:pt-5 lg:px-6">
      {/* PARTICIPANT / PRESENTER STATUS BAR */}
      <div className="mx-auto mb-4 flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Users size={16} aria-hidden="true" />
          <span>
            {totalParticipants}{" "}
            {totalParticipants === 1 ? "participant" : "participants"}
          </span>
        </div>

        {presenter ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
            <MonitorUp size={13} />
            <span>
              {presenter.isLocal
                ? "You are presenting your screen"
                : `${presenter.name} is presenting`}
            </span>
          </div>
        ) : (
          pinnedParticipant && (
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Pin size={13} />
              <span>Pinned: {pinnedParticipant.name}</span>
            </div>
          )
        )}
      </div>

      {/* SPOTLIGHT LAYOUT WHEN SCREEN SHARING OR PINNED */}
      {spotlightTile ? (
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
          <div className="min-w-0">
            <VideoTile
              stream={spotlightTile.stream}
              name={spotlightTile.name}
              muted={spotlightTile.isLocal}
              isLocal={spotlightTile.isLocal}
              isHost={spotlightTile.isHost}
              isCameraOff={spotlightTile.isCameraOff}
              isMuted={spotlightTile.isMuted}
              isHandRaised={
                spotlightTile.isLocal
                  ? isHandRaised
                  : Boolean(spotlightTile.isHandRaised)
              }
              isScreenSharing={Boolean(presenter)}
              isSpotlight
              isPinned={Boolean(pinnedParticipant && !presenter)}
              onTogglePin={
                !presenter && onTogglePin
                  ? () => onTogglePin(spotlightTile.key)
                  : undefined
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex lg:max-h-[72vh] lg:flex-col lg:overflow-y-auto lg:pr-1">
            {!spotlightTile.isLocal && localStream && (
              <VideoTile
                stream={localStream}
                name={currentUser?.name || "You"}
                muted
                isLocal
                isHost={isHost}
                isCameraOff={isCameraOff}
                isMuted={isMuted}
                isHandRaised={isHandRaised}
                isPinned={pinnedTileKey === "local"}
                onTogglePin={
                  !presenter && onTogglePin
                    ? () => onTogglePin("local")
                    : undefined
                }
              />
            )}

            {remoteParticipants
              .filter(([socketId]) => socketId !== spotlightTile.key)
              .map(([socketId, participant]) => (
                <VideoTile
                  key={socketId}
                  stream={remoteStreams?.[socketId]}
                  name={participant?.name || "Participant"}
                  muted={false}
                  isLocal={false}
                  isHost={Boolean(participant?.isHost)}
                  isCameraOff={Boolean(participant?.isCameraOff)}
                  isMuted={Boolean(participant?.isMuted)}
                  isHandRaised={Boolean(participant?.isHandRaised)}
                  isPinned={pinnedTileKey === socketId}
                  onTogglePin={
                    !presenter && onTogglePin
                      ? () => onTogglePin(socketId)
                      : undefined
                  }
                />
              ))}
          </div>
        </div>
      ) : (
        /* STANDARD GRID LAYOUT */
        <div
          className={`mx-auto grid w-full gap-3 sm:gap-4 lg:gap-5 ${gridClass}`}
        >
          {localStream && (
            <VideoTile
              stream={localStream}
              name={currentUser?.name || "You"}
              muted
              isLocal
              isHost={isHost}
              isCameraOff={isCameraOff}
              isMuted={isMuted}
              isHandRaised={isHandRaised}
              isPinned={pinnedTileKey === "local"}
              onTogglePin={onTogglePin ? () => onTogglePin("local") : undefined}
            />
          )}

          {remoteParticipants.map(([socketId, participant]) => (
            <VideoTile
              key={socketId}
              stream={remoteStreams?.[socketId]}
              name={participant?.name || "Participant"}
              muted={false}
              isLocal={false}
              isHost={Boolean(participant?.isHost)}
              isCameraOff={Boolean(participant?.isCameraOff)}
              isMuted={Boolean(participant?.isMuted)}
              isHandRaised={Boolean(participant?.isHandRaised)}
              isPinned={pinnedTileKey === socketId}
              onTogglePin={onTogglePin ? () => onTogglePin(socketId) : undefined}
            />
          ))}
        </div>
      )}

      {/* WAITING STATE */}
      {remoteCount === 0 && !presenter && (
        <div className="mx-auto mt-8 max-w-md text-center">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Users size={21} aria-hidden="true" />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-white">
              Waiting for another participant
            </h3>

            <p className="mt-1.5 text-xs leading-5 text-slate-400">
              Share the meeting ID below to invite someone to this meeting.
            </p>

            <div className="mt-4 flex items-center gap-2">
              <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-center font-mono text-xs text-slate-300">
                <span className="block truncate">{meetingId}</span>
              </div>

              <button
                type="button"
                onClick={copyMeetingId}
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-indigo-600 text-white transition-colors duration-200 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                title="Copy meeting ID"
                aria-label="Copy meeting ID"
              >
                {isCopied("grid-id") ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Copy size={16} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default memo(VideoGrid);
