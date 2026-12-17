import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Search,
  Video,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

import { getMyMeetings } from "../features/meetings/meetingSlice";
import AppNavbar from "../components/layout/AppNavbar";
import MeetingCard from "../components/dashboard/MeetingCard";
import MeetingCardSkeleton from "../components/dashboard/MeetingCardSkeleton";
import MeetingAnalyticsModal from "../components/meetings/MeetingAnalyticsModal";
import { formatDuration } from "../utils/meetingUtils";

const STATUS_FILTERS = ["all", "active", "scheduled", "ended"];
const ROLE_FILTERS = ["all", "host", "participant"];

const MeetingHistory = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  const { meetings = [], isLoading } = useSelector((state) => state.meetings);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedAnalyticsId, setSelectedAnalyticsId] = useState(
    () => searchParams.get("analytics") || null,
  );

  useEffect(() => {
    dispatch(getMyMeetings());
  }, [dispatch]);

  const handleCloseAnalytics = () => {
    setSelectedAnalyticsId(null);
    if (searchParams.has("analytics")) {
      searchParams.delete("analytics");
      setSearchParams(searchParams, { replace: true });
    }
  };

  const filteredMeetings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return meetings.filter((meeting) => {
      if (statusFilter !== "all" && meeting.status !== statusFilter) {
        return false;
      }

      if (roleFilter !== "all" && meeting.myRole !== roleFilter) {
        return false;
      }

      if (query) {
        const matchesTitle = meeting.title?.toLowerCase().includes(query);
        const matchesId = meeting.meetingId?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesId) return false;
      }

      return true;
    });
  }, [meetings, statusFilter, roleFilter, searchQuery]);

  const summary = useMemo(() => {
    const totalDuration = meetings.reduce(
      (sum, m) => sum + (m.durationSeconds || 0),
      0,
    );
    const hosted = meetings.filter((m) => m.myRole === "host").length;
    const attended = meetings.filter((m) => m.myRole !== "host").length;
    return {
      total: meetings.length,
      hosted,
      attended,
      totalDuration,
    };
  }, [meetings]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <AppNavbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* PAGE HEADER */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
              Archive & Attendance
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
              Meeting History
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Review all meetings you hosted or joined, inspect attendance, and
              launch scheduled sessions.
            </p>
          </div>
        </div>

        {/* SUMMARY STATS */}
        <section className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard
            label="Total Meetings"
            value={summary.total}
            icon={<Video size={17} />}
          />
          <SummaryCard
            label="Hosted"
            value={summary.hosted}
            icon={<CheckCircle2 size={17} />}
            accent="emerald"
          />
          <SummaryCard
            label="Joined"
            value={summary.attended}
            icon={<CalendarClock size={17} />}
          />
          <SummaryCard
            label="Total Time"
            value={formatDuration(summary.totalDuration)}
            icon={<Clock3 size={17} />}
          />
        </section>

        {/* SEARCH & FILTERS */}
        <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by meeting title or ID..."
              className="h-10 rounded-xl border-slate-200 bg-slate-50/70 pl-10 text-sm shadow-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* STATUS TABS */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/70 p-1 dark:border-slate-800 dark:bg-slate-950">
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-all ${
                    statusFilter === status
                      ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400"
                      : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {/* ROLE TABS */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/70 p-1 dark:border-slate-800 dark:bg-slate-950">
              {ROLE_FILTERS.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-all ${
                    roleFilter === role
                      ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400"
                      : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {role === "all" ? "All roles" : role}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* LIST */}
        {isLoading ? (
          <div className="space-y-3">
            <MeetingCardSkeleton />
            <MeetingCardSkeleton />
            <MeetingCardSkeleton />
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <BarChart3 size={24} />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-950 dark:text-white">
              No matching meetings found
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Try clearing your search or switching status filters.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMeetings.map((meeting) => (
              <div key={meeting._id || meeting.meetingId} className="space-y-1">
                <MeetingCard
                  meeting={meeting}
                  onViewAnalytics={(id) => setSelectedAnalyticsId(id)}
                />
                {meeting.status !== "ended" && (
                  <div className="flex justify-end px-2">
                    <button
                      type="button"
                      onClick={() => setSelectedAnalyticsId(meeting.meetingId)}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                    >
                      <BarChart3 size={12} />
                      Inspect live attendance & details
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {selectedAnalyticsId && (
        <MeetingAnalyticsModal
          meetingId={selectedAnalyticsId}
          onClose={handleCloseAnalytics}
        />
      )}
    </div>
  );
};

const SummaryCard = ({ label, value, icon, accent = "indigo" }) => {
  const badgeStyle =
    accent === "emerald"
      ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
      : "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400";

  return (
    <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <CardContent className="flex items-center justify-between p-4 sm:p-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="mt-1.5 text-xl font-bold text-slate-950 sm:text-2xl dark:text-white">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${badgeStyle}`}
        >
          {icon}
        </div>
      </CardContent>
    </Card>
  );
};

export default MeetingHistory;
