import { memo, useEffect, useMemo, useRef } from "react";
import { Crown, Hand, Mic, MicOff, MonitorUp, Pin, PinOff, VideoOff } from "lucide-react";

const GRADIENT_CLASS = `
  pointer-events-none
  absolute
  inset-x-0
  bottom-0
  h-24
  bg-gradient-to-t
  from-black/75
  to-transparent
`;

const LABEL_CLASS = `
  flex
  min-w-0
  max-w-[75%]
  items-center
  gap-2
  rounded-lg
  border
  border-white/10
  bg-black/60
  px-3
  py-1.5
  text-xs
  sm:text-sm
  text-white
  shadow-sm
  backdrop-blur-md
`;

const ICON_BUTTON_CLASS = `
  flex
  h-8
  w-8
  sm:h-9
  sm:w-9
  shrink-0
  items-center
  justify-center
  rounded-lg
  border
  border-white/10
  backdrop-blur-md
`;

const VideoTile = ({
  stream,
  name = "Participant",
  muted = false,
  isLocal = false,
  isHost = false,
  isCameraOff = false,
  isMuted = false,
  isScreenSharing = false,
  isHandRaised = false,
  isSpotlight = false,
  isPinned = false,
  onTogglePin,
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (!stream) {
      video.srcObject = null;
      return;
    }

    video.srcObject = stream;

    const playVideo = async () => {
      try {
        await video.play();
      } catch (error) {
        console.debug("Video autoplay waiting:", error?.message);
      }
    };

    playVideo();

    return () => {
      if (video.srcObject === stream) {
        video.srcObject = null;
      }
    };
  }, [stream]);

  const hasUsableVideoTrack = useMemo(() => {
    if (!stream) {
      return false;
    }

    const videoTracks = stream.getVideoTracks();

    return videoTracks.some(
      (track) =>
        track.readyState === "live" &&
        (isScreenSharing || track.enabled !== false),
    );
  }, [stream, isScreenSharing]);

  const showAvatar = (!isScreenSharing && isCameraOff) || !hasUsableVideoTrack;

  const initial = name?.trim()?.charAt(0)?.toUpperCase() || "P";

  const tileClassName = `
    group relative overflow-hidden rounded-2xl border bg-slate-900 shadow-lg shadow-black/25
    ${isScreenSharing ? "border-indigo-500/50 ring-1 ring-indigo-500/30" : "border-slate-800"}
    ${isSpotlight ? "aspect-video w-full h-full max-h-[72vh]" : "aspect-video"}
  `;

  const videoClassName = `
    h-full w-full bg-slate-950
    ${isScreenSharing ? "object-contain" : "object-cover"}
    ${isLocal && !isScreenSharing ? "scale-x-[-1]" : ""}
    ${showAvatar ? "opacity-0" : "opacity-100"}
  `;

  return (
    <div className={tileClassName}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        aria-label={`${name}${isLocal ? " (You)" : ""} video`}
        className={videoClassName}
      />

      {showAvatar && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-slate-900"
          aria-label={`${name} video unavailable`}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-950/40 sm:h-24 sm:w-24">
            <span className="text-3xl font-bold sm:text-4xl">{initial}</span>
          </div>
        </div>
      )}

      <div className={GRADIENT_CLASS} />

      {/* TOP LEFT BADGES */}
      <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
        {isLocal && (
          <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            You
          </div>
        )}

        {isHost && (
          <div className="flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-600/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
            <Crown size={11} />
            Host
          </div>
        )}

        {isScreenSharing && (
          <div className="flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-slate-950/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-300 backdrop-blur-md">
            <MonitorUp size={11} />
            Presenting
          </div>
        )}

        {isHandRaised && (
          <div className="flex items-center gap-1 rounded-full border border-indigo-400/40 bg-indigo-600/90 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm backdrop-blur-md">
            <Hand size={11} />
            Hand raised
          </div>
        )}
      </div>

      {/* TOP RIGHT CAMERA OFF & PIN */}
      <div className="absolute right-3 top-3 flex items-center gap-1.5">
        {typeof onTogglePin === "function" && (
          <button
            type="button"
            onClick={onTogglePin}
            title={isPinned ? "Unpin video" : "Pin video"}
            aria-label={isPinned ? `Unpin ${name}` : `Pin ${name}`}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 backdrop-blur-md transition-opacity sm:h-9 sm:w-9 ${
              isPinned
                ? "bg-indigo-600 text-white opacity-100"
                : "bg-black/60 text-slate-200 opacity-0 hover:bg-black/80 group-hover:opacity-100 focus:opacity-100"
            }`}
          >
            {isPinned ? <PinOff size={15} /> : <Pin size={15} />}
          </button>
        )}

        {isCameraOff && !isScreenSharing && (
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-red-500/90 text-white shadow-sm sm:h-9 sm:w-9"
            aria-label="Camera off"
          >
            <VideoOff size={15} />
          </div>
        )}
      </div>

      {/* BOTTOM NAME + MIC */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3">
        <div className={LABEL_CLASS}>
          <span className="truncate font-medium">
            {name}
            {isLocal && " (You)"}
            {isScreenSharing && " · Screen"}
          </span>
        </div>

        <div
          className={`
            ${ICON_BUTTON_CLASS}
            ${isMuted ? "bg-red-500/90 text-white" : "bg-black/60 text-slate-200"}
          `}
          aria-label={isMuted ? "Microphone muted" : "Microphone active"}
        >
          {isMuted ? <MicOff size={15} /> : <Mic size={15} />}
        </div>
      </div>
    </div>
  );
};

export default memo(VideoTile);
