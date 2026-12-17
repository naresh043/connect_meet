import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { LogIn, ArrowRight, Loader2, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { joinMeeting } from "../../features/meetings/meetingSlice";

const JoinMeeting = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isJoining } = useSelector((state) => state.meetings);

  const [meetingId, setMeetingId] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanMeetingId = meetingId.trim().toUpperCase();

    if (!cleanMeetingId || isJoining) {
      return;
    }

    const result = await dispatch(joinMeeting(cleanMeetingId));

    if (joinMeeting.fulfilled.match(result)) {
      navigate(`/meeting/${cleanMeetingId}`);
    }
  };

  const isDisabled = isJoining || !meetingId.trim();

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-7 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40">
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-52 w-52 rounded-full bg-indigo-50/70 blur-3xl dark:bg-indigo-500/10" />

      <div className="relative">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-400">
              <LogIn size={19} strokeWidth={2.2} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
                Join meeting
              </h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Enter an existing meeting ID
              </p>
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 sm:flex dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Zap size={11} />
            Quick join
          </div>
        </div>

        <p className="mt-5 max-w-lg text-sm leading-6 text-slate-500 dark:text-slate-400">
          Enter the meeting ID shared by your host to enter the pre-join lobby
          instantly.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="meeting-id"
              className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Meeting ID
            </label>

            <Input
              id="meeting-id"
              type="text"
              value={meetingId}
              onChange={(event) =>
                setMeetingId(event.target.value.toUpperCase())
              }
              placeholder="e.g. A82F19C3"
              maxLength={20}
              disabled={isJoining}
              autoComplete="off"
              spellCheck="false"
              className="h-11 rounded-xl border-slate-200 bg-slate-50/70 px-4 font-mono text-sm font-semibold tracking-wider text-slate-900 shadow-none transition placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
            />

            <p className="mt-1.5 text-xs text-slate-400">
              Meeting IDs are not case-sensitive.
            </p>
          </div>

          <Button
            type="submit"
            disabled={isDisabled}
            className="h-12 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 dark:border-indigo-500/30 dark:bg-indigo-600/20 dark:text-indigo-200 dark:hover:bg-indigo-600/30"
          >
            {isJoining ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Joining meeting...
              </>
            ) : (
              <>
                Join meeting
                <ArrowRight size={17} />
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default JoinMeeting;
