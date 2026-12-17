import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Check,
  Loader2,
  Mail,
  Moon,
  Sun,
  User,
  Video,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

import { updateProfile } from "../features/auth/authSlice";
import { getMyMeetings } from "../features/meetings/meetingSlice";
import { useTheme } from "../context/themeContextValue";
import { useToast } from "../context/toastContextValue";
import AppNavbar from "../components/layout/AppNavbar";

const Profile = () => {
  const dispatch = useDispatch();
  const { isDark, setTheme } = useTheme();
  const { showToast } = useToast();

  const { user, isLoading } = useSelector((state) => state.auth);
  const { meetings = [] } = useSelector((state) => state.meetings);

  const [name, setName] = useState(user?.name || "");

  useEffect(() => {
    if (meetings.length === 0) {
      dispatch(getMyMeetings());
    }
  }, [dispatch, meetings.length]);

  const stats = useMemo(() => {
    const hosted = meetings.filter((m) => m.myRole === "host").length;
    const joined = meetings.filter((m) => m.myRole !== "host").length;
    return { total: meetings.length, hosted, joined };
  }, [meetings]);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || isLoading) return;

    const result = await dispatch(updateProfile({ name: cleanName }));

    if (updateProfile.fulfilled.match(result)) {
      showToast({
        type: "success",
        title: "Profile updated",
        description: "Your display name has been saved.",
      });
    } else {
      showToast({
        type: "error",
        title: "Update failed",
        description: result.payload || "Could not update profile.",
      });
    }
  };

  const userInitial = (user?.name || "U").trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <AppNavbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
            Account
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Profile & Preferences
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage your display identity and appearance settings.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_300px]">
          {/* PROFILE FORM */}
          <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="p-6">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-6 dark:border-slate-800">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-2xl font-bold text-white shadow-md shadow-indigo-500/20">
                  {userInitial}
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-slate-950 dark:text-white">
                    {user?.name || "User"}
                  </h2>
                  <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                    {user?.email}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Display name
                  </label>
                  <div className="relative">
                    <User
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <Input
                      id="profile-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={80}
                      disabled={isLoading}
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 text-sm font-medium shadow-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <Input
                      id="profile-email"
                      type="email"
                      value={user?.email || ""}
                      disabled
                      className="h-11 rounded-xl border-slate-200 bg-slate-100 pl-10 text-sm text-slate-500 shadow-none dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={
                    isLoading || !name.trim() || name.trim() === user?.name
                  }
                  className="h-11 cursor-pointer rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      Save changes
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* RIGHT SIDEBAR: THEME & STATS */}
          <div className="space-y-6">
            <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <CardContent className="p-5">
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  Appearance
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Switch between light and dark workspace themes.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    aria-pressed={!isDark}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                      !isDark
                        ? "border-indigo-600 bg-indigo-50 text-indigo-600"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Sun size={15} />
                    Light
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    aria-pressed={isDark}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                      isDark
                        ? "border-indigo-500 bg-indigo-500/15 text-indigo-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Moon size={15} />
                    Dark
                  </button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <CardContent className="p-5">
                <div className="flex items-center gap-2">
                  <Video size={16} className="text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                    Your Activity
                  </h3>
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Total meetings
                    </span>
                    <span className="font-bold text-slate-950 dark:text-white">
                      {stats.total}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Hosted
                    </span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {stats.hosted}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Participated
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {stats.joined}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;
