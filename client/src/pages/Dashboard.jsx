import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";

import {
  Video,
  CalendarClock,
  CheckCircle2,
  Plus,
  ArrowRight,
  Zap,
  History,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import {
  getMyMeetings,
  clearMeetingError,
} from "../features/meetings/meetingSlice";

import AppNavbar from "../components/layout/AppNavbar";
import CreateMeeting from "../components/dashboard/CreateMeeting";
import JoinMeeting from "../components/dashboard/JoinMeeting";
import MeetingCard from "../components/dashboard/MeetingCard";
import MeetingCardSkeleton from "../components/dashboard/MeetingCardSkeleton";
import MeetingAnalyticsModal from "../components/meetings/MeetingAnalyticsModal";

const Dashboard = () => {
  const dispatch = useDispatch();
  const [selectedAnalyticsId, setSelectedAnalyticsId] = useState(null);

  const { user } = useSelector((state) => state.auth);
  const {
    meetings = [],
    isLoading,
    error,
  } = useSelector((state) => state.meetings);

  useEffect(() => {
    dispatch(getMyMeetings());
  }, [dispatch]);

  const firstName = user?.name?.split(" ")?.[0] || "there";

  const stats = useMemo(() => {
    const activeCount = meetings.filter((m) => m.status === "active").length;
    const scheduledCount = meetings.filter(
      (m) => m.status === "scheduled",
    ).length;
    const hostedCount = meetings.filter((m) => m.myRole === "host").length;
    return { activeCount, scheduledCount, hostedCount };
  }, [meetings]);

  const recentMeetings = useMemo(() => meetings.slice(0, 6), [meetings]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <AppNavbar />

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {/* HERO */}
        <section className="relative mb-7 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_10%,rgba(79,70,229,0.08),transparent_38%)] dark:bg-[radial-gradient(circle_at_90%_10%,rgba(99,102,241,0.14),transparent_42%)]" />

          <div className="relative p-6 sm:p-8 lg:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <Badge
                  variant="secondary"
                  className="mb-4 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <Zap size={13} />
                  Meeting workspace
                </Badge>

                <h1 className="max-w-3xl text-3xl font-bold tracking-[-0.03em] text-slate-950 sm:text-4xl lg:text-[42px] dark:text-white">
                  Welcome back,{" "}
                  <span className="text-indigo-600 dark:text-indigo-400">
                    {firstName}
                  </span>
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base dark:text-slate-400">
                  Start an instant meeting, schedule one for later, or jump into
                  an active conversation.
                </p>
              </div>

              <Card className="hidden border-slate-200 bg-white/80 shadow-sm lg:block dark:border-slate-800 dark:bg-slate-950/70">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/15">
                    <CheckCircle2
                      size={18}
                      className="text-emerald-600 dark:text-emerald-400"
                    />
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-400">
                      Platform
                    </p>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      All systems operational
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Total Meetings
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                    {meetings.length}
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                  <Video size={18} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Scheduled
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                    {stats.scheduledCount}
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                  <CalendarClock size={18} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Active Live
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    {stats.activeCount}
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <CheckCircle2 size={18} />
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* ERROR */}
        {error && (
          <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
            <div className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
              <span>{error}</span>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => dispatch(clearMeetingError())}
              className="h-7 w-7 cursor-pointer text-red-500 hover:bg-red-100 dark:hover:bg-red-500/20"
            >
              ×
            </Button>
          </div>
        )}

        {/* ACTIONS */}
        <section className="mb-10">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                Get started
              </p>
              <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
                Start, schedule, or join a meeting
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Connect with your team in seconds.
              </p>
            </div>

            <div className="hidden items-center gap-2 text-xs font-semibold text-slate-400 sm:flex">
              <Plus size={14} />
              Quick actions
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <CreateMeeting />
            <JoinMeeting />
          </div>
        </section>

        {/* RECENT MEETINGS */}
        <section>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                Activity
              </p>
              <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
                Recent meetings
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Meetings you hosted or participated in.
              </p>
            </div>

            <Link
              to="/meetings"
              className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-indigo-200 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:text-indigo-400"
            >
              <History size={14} />
              View full history & analytics
              <ArrowRight size={13} />
            </Link>
          </div>

          {isLoading && (
            <div className="space-y-3">
              <MeetingCardSkeleton />
              <MeetingCardSkeleton />
              <MeetingCardSkeleton />
            </div>
          )}

          {!isLoading && meetings.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <Video size={25} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-950 dark:text-white">
                Your meeting history is empty
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                Create or schedule your first meeting above and it will appear
                here for quick access.
              </p>
            </div>
          )}

          {!isLoading && meetings.length > 0 && (
            <div className="space-y-3">
              {recentMeetings.map((meeting) => (
                <MeetingCard
                  key={meeting._id || meeting.meetingId}
                  meeting={meeting}
                  onViewAnalytics={(id) => setSelectedAnalyticsId(id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="mt-12 pt-6">
          <Separator className="mb-6 dark:bg-slate-800" />
          <div className="flex flex-col gap-2 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} ConnectMeet</p>
            <div className="flex items-center gap-1">
              Simple meetings. Better conversations.
              <ArrowRight size={12} />
            </div>
          </div>
        </footer>
      </main>

      {selectedAnalyticsId && (
        <MeetingAnalyticsModal
          meetingId={selectedAnalyticsId}
          onClose={() => setSelectedAnalyticsId(null)}
        />
      )}
    </div>
  );
};

export default Dashboard;
