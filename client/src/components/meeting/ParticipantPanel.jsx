import {
  Users,
  X,
  Crown,
  Hand,
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  CheckCircle2,
  UserX,
  VolumeX,
} from "lucide-react";

import { useEffect } from "react";

import {
  getRemoteCameraStatus,
  getRemoteMicStatus,
} from "../../utils/meetingUtils";

const ParticipantPanel = ({
  currentUser,
  remoteUsers,
  remoteStreams,
  isMuted,
  isCameraOff,
  isScreenSharing = false,
  isHandRaised = false,
  isHost = false,
  onMuteParticipant,
  onMuteAll,
  onRemoveParticipant,
  onClose,
}) => {
  const remoteEntries = Object.entries(remoteUsers || {});

  const remoteCount = remoteEntries.length;

  const participantCount = 1 + remoteCount;

  const raisedHandCount =
    (isHandRaised ? 1 : 0) +
    remoteEntries.filter(([, p]) => Boolean(p?.isHandRaised)).length;

  /*
   * =====================================================
   * ESCAPE KEY
   * =====================================================
   */

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  /*
   * =====================================================
   * PREVENT BODY SCROLL ON MOBILE
   * =====================================================
   */

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  /*
   * =====================================================
   * RENDER
   * =====================================================
   */

  return (
    <>
      {/* =================================================
          MOBILE BACKDROP
      ================================================= */}

      <div
        className="
          fixed
          inset-0
          z-[90]
          bg-black/60
          backdrop-blur-[2px]
          sm:hidden
        "
        onClick={onClose}
        aria-hidden="true"
      />

      {/* =================================================
          PANEL
      ================================================= */}

      <div
        className="
          fixed
          bottom-0
          right-0
          top-0
          z-[100]
          w-full
          max-w-sm
          sm:bottom-auto
          sm:right-4
          sm:top-20
          sm:w-80
        "
        role="dialog"
        aria-modal="true"
        aria-labelledby="participants-title"
      >
        <div
          className="
            flex
            h-full
            flex-col
            overflow-hidden
            border-slate-200
            bg-white
            shadow-2xl
            shadow-slate-900/15
            sm:h-auto
            sm:max-h-[calc(100vh-100px)]
            sm:rounded-2xl
            sm:border
            dark:border-slate-800
            dark:bg-slate-950
            dark:shadow-black/40
          "
        >
          {/* =================================================
              HEADER
          ================================================= */}

          <div
            className="
              flex
              shrink-0
              items-center
              justify-between
              border-b
              border-slate-200
              px-4
              py-4
              dark:border-slate-800
            "
          >
            <div className="flex min-w-0 items-center gap-3">
              {/* ICON */}

              <div
                className="
                  flex
                  h-10
                  w-10
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  bg-indigo-50
                  text-indigo-600
                  dark:bg-indigo-500/10
                  dark:text-indigo-400
                "
              >
                <Users size={18} strokeWidth={2.2} />
              </div>

              {/* TITLE */}

              <div className="min-w-0">
                <h2
                  id="participants-title"
                  className="
                    text-sm
                    font-semibold
                    text-slate-950
                    dark:text-white
                  "
                >
                  Participants
                </h2>

                <p className="mt-0.5 text-xs text-slate-500">
                  {participantCount}{" "}
                  {participantCount === 1 ? "person" : "people"}
                </p>
              </div>
            </div>

            {/* CLOSE */}

            <button
              type="button"
              onClick={onClose}
              title="Close participants"
              aria-label="Close participants"
              className="
                flex
                h-9
                w-9
                shrink-0
                items-center
                justify-center
                rounded-lg
                text-slate-500
                transition-all
                duration-200
                cursor-pointer
                focus:outline-none
                focus:ring-2
                focus:ring-indigo-500/40
                hover:bg-slate-100
                hover:text-slate-900
                dark:text-slate-400
                dark:hover:bg-slate-800
                dark:hover:text-white
              "
            >
              <X size={18} strokeWidth={2.2} />
            </button>
          </div>

          {/* =================================================
              PARTICIPANT COUNT BAR
          ================================================= */}

          <div
            className="
              flex
              shrink-0
              items-center
              justify-between
              border-b
              border-slate-200/80
              bg-slate-50
              px-4
              py-2.5
              dark:border-slate-800/80
              dark:bg-slate-900/40
            "
          >
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span
                  className="
                    absolute
                    inline-flex
                    h-full
                    w-full
                    animate-ping
                    rounded-full
                    bg-emerald-500
                    opacity-50
                    dark:bg-emerald-400
                  "
                />

                <span
                  className="
                    relative
                    inline-flex
                    h-2
                    w-2
                    rounded-full
                    bg-emerald-500
                    dark:bg-emerald-400
                  "
                />
              </span>

              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                In this meeting
              </span>

              {raisedHandCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Hand size={10} />
                  {raisedHandCount}
                </span>
              )}
            </div>

            {isHost && remoteCount > 0 && typeof onMuteAll === "function" ? (
              <button
                type="button"
                onClick={onMuteAll}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
              >
                <VolumeX size={11} />
                Mute all
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500">
                {participantCount}
              </span>
            )}
          </div>

          {/* =================================================
              LIST
          ================================================= */}

          <div
            className="
              min-h-0
              flex-1
              overflow-y-auto
              overscroll-contain
              scrollbar-thin
              scrollbar-track-transparent
              scrollbar-thumb-slate-800
            "
          >
            {/* =================================================
                CURRENT USER
            ================================================= */}

            <ParticipantRow
              name={currentUser?.name || "You"}
              email={currentUser?.email}
              isYou
              isHost={isHost}
              isScreenSharing={isScreenSharing}
              isHandRaised={isHandRaised}
              muted={isMuted}
              cameraOff={isCameraOff}
            />

            {/* =================================================
                REMOTE USERS
            ================================================= */}

            {remoteEntries.map(([socketId, participant]) => {
              const stream = remoteStreams?.[socketId];
              const remoteMuted = getRemoteMicStatus(participant, stream);

              return (
                <ParticipantRow
                  key={socketId}
                  name={participant?.name || "Participant"}
                  email={participant?.email}
                  isHost={Boolean(participant?.isHost)}
                  isScreenSharing={Boolean(participant?.isScreenSharing)}
                  isHandRaised={Boolean(participant?.isHandRaised)}
                  muted={remoteMuted}
                  cameraOff={getRemoteCameraStatus(participant, stream)}
                  canModerate={isHost && !participant?.isHost}
                  onMute={
                    !remoteMuted && typeof onMuteParticipant === "function"
                      ? () => onMuteParticipant(socketId)
                      : undefined
                  }
                  onRemove={
                    typeof onRemoveParticipant === "function"
                      ? () => onRemoveParticipant(socketId)
                      : undefined
                  }
                />
              );
            })}

            {/* =================================================
                EMPTY STATE
            ================================================= */}

            {remoteCount === 0 && (
              <div className="px-5 py-9 text-center">
                <div
                  className="
                    mx-auto
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-xl
                    border
                    border-slate-200
                    bg-slate-50
                    text-slate-400
                    dark:border-slate-800
                    dark:bg-slate-900
                    dark:text-slate-600
                  "
                >
                  <Users size={21} strokeWidth={1.8} />
                </div>

                <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                  You are the only participant
                </p>

                <p className="mx-auto mt-1.5 max-w-[220px] text-xs leading-5 text-slate-500 dark:text-slate-600">
                  Share the meeting link to invite someone to this meeting.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

/*
 * =====================================================
 * PARTICIPANT ROW
 * =====================================================
 */

const ParticipantRow = ({
  name,
  email,
  isYou = false,
  isHost = false,
  isScreenSharing = false,
  isHandRaised = false,
  muted = false,
  cameraOff = false,
  canModerate = false,
  onMute,
  onRemove,
}) => {
  const avatar = (name || "P").trim().charAt(0).toUpperCase() || "P";

  return (
    <div
      className="
        group
        flex
        items-center
        gap-3
        border-b
        border-slate-200/80
        px-4
        py-3
        transition-colors
        duration-150
        hover:bg-slate-50
        dark:border-slate-800/80
        dark:hover:bg-slate-900/60
      "
    >
      {/* =================================================
          AVATAR
      ================================================= */}

      <div
        className={`
          relative
          flex
          h-10
          w-10
          shrink-0
          items-center
          justify-center
          rounded-full
          ${isYou ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}
        `}
      >
        <span className="text-sm font-semibold">{avatar}</span>

        {/* ONLINE INDICATOR */}

        <span
          className="
            absolute
            bottom-0
            right-0
            h-2.5
            w-2.5
            rounded-full
            border-2
            border-white
            bg-emerald-500
            dark:border-slate-950
            dark:bg-emerald-400
          "
          title="Connected"
        />
      </div>

      {/* =================================================
          USER INFO
      ================================================= */}

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <p
            className="
              min-w-0
              truncate
              text-sm
              font-medium
              text-slate-950
              dark:text-white
            "
            title={name}
          >
            {name}
          </p>

          {isYou && (
            <span
              className="
                shrink-0
                rounded-full
                bg-indigo-50
                px-2
                py-0.5
                text-[10px]
                font-semibold
                text-indigo-600
                dark:bg-indigo-500/10
                dark:text-indigo-400
              "
            >
              You
            </span>
          )}

          {isHost && (
            <span
              className="
                inline-flex
                shrink-0
                items-center
                gap-1
                rounded-full
                bg-indigo-100
                px-2
                py-0.5
                text-[10px]
                font-semibold
                text-indigo-700
                dark:bg-indigo-600/20
                dark:text-indigo-300
              "
            >
              <Crown size={10} />
              Host
            </span>
          )}
        </div>

        {email ? (
          <p
            className="
              mt-0.5
              truncate
              text-xs
              text-slate-500
              dark:text-slate-400
            "
            title={email}
          >
            {email}
          </p>
        ) : (
          <div className="mt-0.5 flex items-center gap-1">
            <CheckCircle2 size={10} className="text-emerald-500" />

            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Connected
            </span>
          </div>
        )}
      </div>

      {/* =================================================
          MEDIA STATUS
      ================================================= */}

      <div className="flex shrink-0 items-center gap-1.5">
        {isHandRaised && (
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
            title="Hand raised"
          >
            <Hand size={14} strokeWidth={2} />
          </div>
        )}

        {isScreenSharing && (
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
            title="Presenting screen"
          >
            <MonitorUp size={14} strokeWidth={2} />
          </div>
        )}

        <MediaStatus type="mic" off={muted} />

        <MediaStatus type="camera" off={cameraOff} />

        {canModerate && onMute && (
          <button
            type="button"
            onClick={onMute}
            title={`Mute ${name}`}
            aria-label={`Mute ${name}`}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <VolumeX size={14} />
          </button>
        )}

        {canModerate && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            title={`Remove ${name}`}
            aria-label={`Remove ${name}`}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-red-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-500/15"
          >
            <UserX size={14} />
          </button>
        )}
      </div>
    </div>
  );
};

/*
 * =====================================================
 * MEDIA STATUS
 * =====================================================
 */

const MediaStatus = ({ type, off }) => {
  const isMic = type === "mic";

  const Icon = isMic ? (off ? MicOff : Mic) : off ? VideoOff : Video;

  return (
    <div
      className={`
        flex
        h-7
        w-7
        items-center
        justify-center
        rounded-lg
        ${
          off
            ? "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
            : "bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-500"
        }
      `}
      title={
        isMic
          ? off
            ? "Microphone muted"
            : "Microphone on"
          : off
            ? "Camera off"
            : "Camera on"
      }
    >
      <Icon size={14} strokeWidth={2} />
    </div>
  );
};

export default ParticipantPanel;
