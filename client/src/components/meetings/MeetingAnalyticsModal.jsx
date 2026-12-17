import { useEffect, useState } from "react";
import {
  CalendarClock,
  Clock3,
  Crown,
  Loader2,
  MessageSquare,
  Users,
  X,
} from "lucide-react";

import meetingService from "../../services/meetingService";
import { formatDateTime, formatDuration } from "../../utils/meetingUtils";

const MeetingAnalyticsModal = ({ meetingId, onClose }) => {
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!meetingId) return;

    let mounted = true;

    const loadAnalytics = async () => {
      try {
        setIsLoading(true);
        setError("");
        const response = await meetingService.getMeetingAnalytics(meetingId);
        if (mounted) {
          setAnalytics(response.analytics);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err?.response?.data?.message ||
              "Unable to load meeting analytics.",
          );
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadAnalytics();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      mounted = false;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [meetingId, onClose]);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analytics-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Meeting Analytics
            </p>
            <h2
              id="analytics-modal-title"
              className="mt-0.5 truncate text-lg font-bold text-slate-950 dark:text-white"
            >
              {analytics?.title || `Meeting ${meetingId}`}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
              ID: {meetingId}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-14 text-slate-500 dark:text-slate-400">
              <Loader2 size={24} className="animate-spin text-indigo-600" />
              <p className="mt-3 text-sm">Loading meeting analytics...</p>
            </div>
          )}

          {!isLoading && error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
              {error}
            </div>
          )}

          {!isLoading && !error && analytics && (
            <div className="space-y-6">
              {/* DESCRIPTION */}
              {analytics.description && (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  {analytics.description}
                </p>
              )}

              {/* METRICS GRID */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MetricCard
                  icon={<Clock3 size={16} />}
                  label="Duration"
                  value={formatDuration(analytics.durationSeconds)}
                />
                <MetricCard
                  icon={<Users size={16} />}
                  label="Participants"
                  value={String(analytics.totalParticipants)}
                />
                <MetricCard
                  icon={<Users size={16} />}
                  label="Active now"
                  value={String(analytics.activeParticipants)}
                  accent="emerald"
                />
                <MetricCard
                  icon={<MessageSquare size={16} />}
                  label="Messages"
                  value={String(analytics.messageCount ?? 0)}
                />
              </div>

              {/* TIMELINE DETAILS */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <span className="font-medium text-slate-400">Host</span>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                    {analytics.host?.name || "Host"}
                  </p>
                </div>

                <div>
                  <span className="font-medium text-slate-400">
                    {analytics.scheduledFor ? "Scheduled for" : "Started at"}
                  </span>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                    {formatDateTime(
                      analytics.startedAt || analytics.scheduledFor,
                    )}
                  </p>
                </div>

                <div>
                  <span className="font-medium text-slate-400">Ended at</span>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                    {analytics.endedAt
                      ? formatDateTime(analytics.endedAt)
                      : analytics.status === "active"
                        ? "In progress"
                        : "Not started"}
                  </p>
                </div>
              </div>

              {/* ATTENDANCE TABLE */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Participant Attendance
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {analytics.attendance.length} recorded
                  </span>
                </div>

                {analytics.attendance.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800">
                    No participant records yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {analytics.attendance.map((person) => (
                      <div
                        key={person.id}
                        className="flex flex-col justify-between gap-2 bg-white px-4 py-3 sm:flex-row sm:items-center dark:bg-slate-900"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {person.name}
                            </span>

                            {person.role === "host" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                                <Crown size={10} />
                                Host
                              </span>
                            )}

                            {person.isActive && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                                Online
                              </span>
                            )}
                          </div>

                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {person.email}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span>
                            In:{" "}
                            <strong className="font-medium text-slate-700 dark:text-slate-200">
                              {person.joinedAt
                                ? formatDateTime(person.joinedAt)
                                : "—"}
                            </strong>
                          </span>

                          <span>
                            Out:{" "}
                            <strong className="font-medium text-slate-700 dark:text-slate-200">
                              {person.leftAt
                                ? formatDateTime(person.leftAt)
                                : person.isActive
                                  ? "Active"
                                  : "—"}
                            </strong>
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            <CalendarClock size={11} />
                            {formatDuration(person.durationSeconds)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MetricCard = ({ icon, label, value, accent = "indigo" }) => {
  const iconColors =
    accent === "emerald"
      ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
      : "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center gap-2">
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-lg ${iconColors}`}
        >
          {icon}
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      </div>
      <p className="mt-2 text-lg font-bold text-slate-950 dark:text-white">
        {value}
      </p>
    </div>
  );
};

export default MeetingAnalyticsModal;
