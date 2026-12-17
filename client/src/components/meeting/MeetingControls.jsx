import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  Users,
  Copy,
  Check,
  Phone,
  MessageCircle,
} from "lucide-react";

import useClipboard from "../../hooks/useClipboard";
import { useToast } from "../../context/toastContextValue";

const MeetingControls = ({
  isMuted,
  isCameraOff,
  isScreenSharing = false,
  isHost = false,
  unreadChatCount = 0,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  onLeave,
  onParticipants,
  onChat,
}) => {
  const { isCopied, copy } = useClipboard();
  const { showToast } = useToast();

  const copyMeetingLink = async () => {
    const ok = await copy(window.location.href, "controls-link");
    if (ok) {
      showToast({
        type: "success",
        title: "Meeting link copied",
        description: "Invite link copied to clipboard.",
      });
    }
  };

  const baseButtonClass =
    "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-200 cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-indigo-500/40 sm:h-12 sm:w-12";

  return (
    <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 sm:bottom-6">
      <div className="flex items-center gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-950/95 px-2.5 py-2.5 shadow-2xl shadow-black/50 backdrop-blur-xl sm:gap-2 sm:px-3">
        {/* MICROPHONE */}
        <button
          type="button"
          onClick={onToggleMic}
          title={isMuted ? "Unmute microphone" : "Mute microphone"}
          aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={isMuted}
          className={`${baseButtonClass} ${
            isMuted
              ? "bg-red-500 text-white shadow-md shadow-red-950/30 hover:bg-red-600"
              : "bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white"
          }`}
        >
          {isMuted ? <MicOff size={19} /> : <Mic size={19} />}
        </button>

        {/* CAMERA */}
        <button
          type="button"
          onClick={onToggleCamera}
          title={isCameraOff ? "Turn camera on" : "Turn camera off"}
          aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
          aria-pressed={isCameraOff}
          className={`${baseButtonClass} ${
            isCameraOff
              ? "bg-red-500 text-white shadow-md shadow-red-950/30 hover:bg-red-600"
              : "bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white"
          }`}
        >
          {isCameraOff ? <VideoOff size={19} /> : <Video size={19} />}
        </button>

        {/* SCREEN SHARE */}
        <button
          type="button"
          onClick={onToggleScreenShare}
          title={isScreenSharing ? "Stop sharing screen" : "Share screen"}
          aria-label={isScreenSharing ? "Stop sharing screen" : "Share screen"}
          aria-pressed={isScreenSharing}
          className={`${baseButtonClass} ${
            isScreenSharing
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/40 hover:bg-indigo-700"
              : "bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white"
          }`}
        >
          {isScreenSharing ? <MonitorOff size={19} /> : <MonitorUp size={19} />}
        </button>

        {/* PARTICIPANTS */}
        <button
          type="button"
          onClick={onParticipants}
          title="Participants"
          aria-label="Open participants"
          className={`${baseButtonClass} bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white`}
        >
          <Users size={19} />
        </button>

        {/* CHAT WITH UNREAD BADGE */}
        <button
          type="button"
          onClick={onChat}
          title="Meeting chat"
          aria-label="Open meeting chat"
          className={`${baseButtonClass} bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white`}
        >
          <MessageCircle size={19} />
          {unreadChatCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white ring-2 ring-slate-950">
              {unreadChatCount > 99 ? "99+" : unreadChatCount}
            </span>
          )}
        </button>

        {/* COPY LINK */}
        <button
          type="button"
          onClick={copyMeetingLink}
          title={isCopied("controls-link") ? "Meeting link copied" : "Copy meeting link"}
          aria-label={isCopied("controls-link") ? "Meeting link copied" : "Copy meeting link"}
          className={`${baseButtonClass} hidden bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white sm:flex`}
        >
          {isCopied("controls-link") ? (
            <Check size={19} className="text-emerald-400" />
          ) : (
            <Copy size={19} />
          )}
        </button>

        {/* DIVIDER */}
        <div
          aria-hidden="true"
          className="mx-1 h-7 w-px shrink-0 bg-slate-800"
        />

        {/* LEAVE / END MEETING */}
        <button
          type="button"
          onClick={onLeave}
          title={isHost ? "Leave or end meeting" : "Leave meeting"}
          aria-label={isHost ? "Leave or end meeting" : "Leave meeting"}
          className={`${baseButtonClass} bg-red-500 text-white shadow-md shadow-red-950/30 hover:bg-red-600 focus:ring-red-500/40`}
        >
          <Phone size={19} className="rotate-[135deg]" />
        </button>
      </div>
    </div>
  );
};

export default MeetingControls;
