import { Link } from "react-router-dom";
import { Home, Video } from "lucide-react";

import ThemeToggle from "../components/layout/ThemeToggle";

const NotFound = () => {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/20">
        <Video size={26} />
      </div>

      <h1 className="mt-6 text-6xl font-bold tracking-tight text-slate-950 dark:text-white">
        404
      </h1>

      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        The page you are looking for does not exist or has been moved.
      </p>

      <Link
        to="/"
        className="mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-colors hover:bg-indigo-700"
      >
        <Home size={16} />
        Go Home
      </Link>
    </div>
  );
};

export default NotFound;
