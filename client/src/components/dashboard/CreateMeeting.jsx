import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
  Video,
  ArrowUpRight,
  Loader2,
  CalendarClock,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { createMeeting } from "../../features/meetings/meetingSlice";
import { useToast } from "../../context/toastContextValue";

const getDefaultScheduleValue = () => {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const CreateMeeting = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const { isCreating } = useSelector((state) => state.meetings);

  const [mode, setMode] = useState("instant"); // "instant" | "scheduled"
  const [title, setTitle] = useState("");
  const [scheduledFor, setScheduledFor] = useState(getDefaultScheduleValue);
  const [description, setDescription] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanTitle = title.trim();
    if (!cleanTitle || isCreating) {
      return;
    }

    if (mode === "scheduled" && !scheduledFor) {
      showToast({
        type: "warning",
        title: "Select a date & time",
        description: "Please choose when the meeting should take place.",
      });
      return;
    }

    const payload =
      mode === "scheduled"
        ? {
            title: cleanTitle,
            scheduledFor: new Date(scheduledFor).toISOString(),
            description: description.trim(),
          }
        : { title: cleanTitle };

    const result = await dispatch(createMeeting(payload));

    if (createMeeting.fulfilled.match(result)) {
      const meeting = result.payload.meeting;

      if (mode === "scheduled") {
        showToast({
          type: "success",
          title: "Meeting scheduled",
          description: `"${meeting.title}" (${meeting.meetingId}) added to your meetings.`,
        });
        setTitle("");
        setDescription("");
        setScheduledFor(getDefaultScheduleValue());
      } else {
        navigate(`/meeting/${meeting.meetingId}`);
      }
    }
  };

  const isDisabled =
    isCreating ||
    !title.trim() ||
    (mode === "scheduled" && !scheduledFor);

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-7 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40">
      <div className="pointer-events-none absolute -right-24 -top-24 h-52 w-52 rounded-full bg-indigo-50/70 blur-3xl dark:bg-indigo-500/10" />

      <div className="relative">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
              {mode === "scheduled" ? (
                <CalendarClock size={19} strokeWidth={2.2} />
              ) : (
                <Video size={19} strokeWidth={2.2} />
              )}
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
                {mode === "scheduled" ? "Schedule meeting" : "Create meeting"}
              </h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {mode === "scheduled"
                  ? "Plan a session for later"
                  : "Start an instant video session"}
              </p>
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setMode("instant")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                mode === "instant"
                  ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Zap size={12} />
              Instant
            </button>
            <button
              type="button"
              onClick={() => setMode("scheduled")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                mode === "scheduled"
                  ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <CalendarClock size={12} />
              Schedule
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="meeting-title"
              className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Meeting title
            </label>

            <Input
              id="meeting-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Product team sync"
              maxLength={100}
              disabled={isCreating}
              autoComplete="off"
              className="h-11 rounded-xl border-slate-200 bg-slate-50/70 px-4 text-sm font-medium text-slate-900 shadow-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
            />

            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Choose a recognizable name
              </span>
              <span className="text-xs text-slate-400">{title.length}/100</span>
            </div>
          </div>

          {mode === "scheduled" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="meeting-schedule"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Date & time
                </label>
                <Input
                  id="meeting-schedule"
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  disabled={isCreating}
                  className="h-11 rounded-xl border-slate-200 bg-slate-50/70 px-3 text-xs font-medium text-slate-900 shadow-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="meeting-description"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Agenda (optional)
                </label>
                <Input
                  id="meeting-description"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short topic or notes"
                  maxLength={300}
                  disabled={isCreating}
                  className="h-11 rounded-xl border-slate-200 bg-slate-50/70 px-3 text-xs font-medium text-slate-900 shadow-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          )}

          <Button
            type="submit"
            disabled={isDisabled}
            className="h-12 w-full cursor-pointer rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-lg disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {isCreating ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                {mode === "scheduled"
                  ? "Scheduling meeting..."
                  : "Creating meeting..."}
              </>
            ) : (
              <>
                {mode === "scheduled" ? "Schedule meeting" : "Start meeting now"}
                <ArrowUpRight size={17} />
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default CreateMeeting;
