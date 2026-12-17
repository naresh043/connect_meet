import { useNavigate } from "react-router-dom";
import {
  Video,
  ArrowRight,
  Copy,
  Check,
  Clock3,
  CalendarClock,
  Users,
  BarChart3,
  Lock,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import useClipboard from "../../hooks/useClipboard";
import { useToast } from "../../context/toastContextValue";
import { formatDateTime, formatDuration } from "../../utils/meetingUtils";

const MeetingCard = ({ meeting, onViewAnalytics }) => {
  const navigate = useNavigate();
  const { isCopied, copy } = useClipboard();
  const { showToast } = useToast();

  const isEnded = meeting.status === "ended";
  const isScheduled = meeting.status === "scheduled";
  const isHost = meeting.myRole === "host";

  const handleAction = () => {
    if (isEnded) {
      if (onViewAnalytics) {
        onViewAnalytics(meeting.meetingId);
      } else {
        navigate(`/meetings?analytics=${meeting.meetingId}`);
      }
      return;
    }

    navigate(`/meeting/${meeting.meetingId}`);
  };

  const handleCopy = async () => {
    const ok = await copy(meeting.meetingId, meeting.meetingId);
    if (ok) {
      showToast({
        type: "success",
        title: "Meeting ID copied",
        description: meeting.meetingId,
      });
    }
  };

  const statusBadgeClass = isEnded
    ? "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
    : isScheduled
      ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
      : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400";

  return (
    <article className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* LEFT */}
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-400 dark:group-hover:bg-indigo-500/25">
            {isScheduled ? (
              <CalendarClock size={19} strokeWidth={2.2} />
            ) : (
              <Video size={19} strokeWidth={2.2} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-bold tracking-tight text-slate-950 sm:text-lg dark:text-white">
                {meeting.title}
              </h3>

              <Badge
                variant="outline"
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusBadgeClass}`}
              >
                {meeting.status === "active" && (
                  <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
                {meeting.status}
              </Badge>

              {meeting.myRole && (
                <Badge
                  variant="outline"
                  className="rounded-full border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {isHost ? "Host" : "Joined"}
                </Badge>
              )}

              {meeting.isLocked && !isEnded && (
                <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400">
                  <Lock size={10} />
                  Locked
                </span>
              )}
            </div>

            {/* ID + Copy */}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-400">ID</span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold tracking-wider text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {meeting.meetingId}
              </span>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleCopy}
                title="Copy meeting ID"
                className="h-7 w-7 cursor-pointer rounded-md text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
              >
                {isCopied(meeting.meetingId) ? (
                  <Check size={14} className="text-emerald-500" />
                ) : (
                  <Copy size={14} />
                )}
              </Button>
            </div>

            {/* Meta row */}
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={13} />
                {isScheduled && meeting.scheduledFor
                  ? `Scheduled: ${formatDateTime(meeting.scheduledFor)}`
                  : formatDateTime(meeting.startedAt || meeting.createdAt)}
              </span>

              {typeof meeting.participantCount === "number" && (
                <span className="inline-flex items-center gap-1">
                  <Users size={13} />
                  {meeting.participantCount}{" "}
                  {meeting.participantCount === 1 ? "participant" : "participants"}
                </span>
              )}

              {meeting.durationSeconds > 0 && (
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  {formatDuration(meeting.durationSeconds)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT ACTION */}
        <Button
          type="button"
          onClick={handleAction}
          variant="outline"
          className={
            isEnded
              ? "h-10 w-full shrink-0 cursor-pointer gap-2 rounded-xl border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
              : "h-10 w-full shrink-0 cursor-pointer gap-2 rounded-xl border-indigo-200 bg-indigo-50 px-5 text-sm font-semibold text-indigo-600 shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-600 hover:bg-indigo-600 hover:text-white hover:shadow-md sm:w-auto dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-600 dark:hover:text-white"
          }
        >
          {isEnded ? (
            <>
              <BarChart3 size={15} />
              View analytics
            </>
          ) : (
            <>
              {isScheduled && isHost ? "Start meeting" : "Join meeting"}
              <ArrowRight size={16} />
            </>
          )}
        </Button>
      </div>
    </article>
  );
};

export default MeetingCard;
