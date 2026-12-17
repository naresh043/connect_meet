import {
  Users,
  Clock3,
  Copy,
  Check,
  Link as LinkIcon,
  Video,
  Lock,
  Unlock,
  Loader2,
} from "lucide-react";

import useClipboard from "../../hooks/useClipboard";
import { useToast } from "../../context/toastContextValue";

const MeetingHeader = ({
  meetingId,
  meetingTitle,
  participantCount,
  isConnected,
  isHost = false,
  isLocked = false,
  isUpdatingLock = false,
  meetingTime,
  onParticipants,
  onToggleLock,
}) => {
  const { isCopied, copy } = useClipboard();
  const { showToast } = useToast();

  const copyMeetingId = async () => {
    const ok = await copy(meetingId, "id");
    if (ok) {
      showToast({
        type: "success",
        title: "Meeting ID copied",
        description: meetingId,
      });
    }
  };

  const copyMeetingLink = async () => {
    const link = `${window.location.origin}/meeting/${meetingId}`;
    const ok = await copy(link, "link");
    if (ok) {
      showToast({
        type: "success",
        title: "Meeting link copied",
        description: "Share this link with participants to join.",
      });
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 shadow-lg shadow-black/10 backdrop-blur-xl">
      <div className="px-3 py-3 sm:px-5 sm:py-3.5 lg:px-6">
        <div className="flex items-center justify-between gap-3">
          {/* BRAND & TITLE */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-950/40 sm:flex">
              <Video size={18} strokeWidth={2.2} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
                  {meetingTitle || "ConnectMeet"}
                </h1>

                <div
                  className={`hidden items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:flex ${
                    isConnected
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                      : "border-red-500/20 bg-red-500/10 text-red-400"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isConnected ? "bg-emerald-400" : "bg-red-400"
                    }`}
                  />
                  {isConnected ? "Live" : "Connecting..."}
                </div>

                {isLocked && (
                  <div className="flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                    <Lock size={10} />
                    Locked
                  </div>
                )}
              </div>

              <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                <span className="shrink-0 text-[10px] text-slate-500 sm:text-xs">
                  Meeting ID
                </span>
                <span
                  className="truncate font-mono text-[10px] text-slate-300 sm:text-xs"
                  title={meetingId}
                >
                  {meetingId}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT ACTIONS */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {isHost && typeof onToggleLock === "function" && (
              <button
                type="button"
                onClick={onToggleLock}
                disabled={isUpdatingLock}
                title={isLocked ? "Unlock meeting" : "Lock meeting"}
                aria-label={isLocked ? "Unlock meeting" : "Lock meeting"}
                className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isLocked
                    ? "border-red-500/30 bg-red-500/15 text-red-300 hover:bg-red-500/25"
                    : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {isUpdatingLock ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : isLocked ? (
                  <Unlock size={14} />
                ) : (
                  <Lock size={14} />
                )}
                <span className="hidden md:inline">
                  {isLocked ? "Unlock" : "Lock"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onParticipants}
              title="Participants"
              aria-label={`Open participants, ${participantCount}`}
              className="flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 text-slate-300 transition-all duration-200 hover:border-slate-700 hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <Users size={15} strokeWidth={2.2} />
              <span className="text-xs font-medium sm:text-sm">
                {participantCount}
              </span>
            </button>

            <div
              className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 text-slate-300"
              title="Meeting duration"
            >
              <Clock3 size={14} strokeWidth={2.2} />
              <span className="font-mono text-[11px] tabular-nums sm:text-xs">
                {meetingTime}
              </span>
            </div>
          </div>
        </div>

        {/* COPY ACTIONS */}
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={copyMeetingId}
            className="flex min-h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white sm:flex-none"
          >
            {isCopied("id") ? (
              <>
                <Check size={13} className="text-emerald-400" />
                <span>Copied ID</span>
              </>
            ) : (
              <>
                <Copy size={13} />
                <span>Copy ID</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={copyMeetingLink}
            className="flex min-h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 sm:flex-none"
          >
            {isCopied("link") ? (
              <>
                <Check size={13} />
                <span>Copied Link</span>
              </>
            ) : (
              <>
                <LinkIcon size={13} />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

export default MeetingHeader;
