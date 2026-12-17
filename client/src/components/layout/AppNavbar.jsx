import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  ChevronDown,
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
  User,
  Video,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { logout } from "../../features/auth/authSlice";
import { useTheme } from "../../context/themeContextValue";
import ThemeToggle from "./ThemeToggle";

const NAV_ITEMS = [
  { label: "Dashboard", path: "/dashboard", Icon: LayoutDashboard },
  { label: "History", path: "/meetings", Icon: History },
  { label: "Profile", path: "/profile", Icon: User },
];

const AppNavbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();

  const { user } = useSelector((state) => state.auth);
  const userInitial = user?.name?.charAt(0)?.toUpperCase() || "U";

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* BRAND */}
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="relative">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
              <Video size={19} strokeWidth={2.4} />
            </div>
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-950" />
          </div>

          <div>
            <span className="block text-lg font-bold tracking-tight text-slate-950 dark:text-white">
              ConnectMeet
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400 sm:block">
              Meet. Connect. Collaborate.
            </span>
          </div>
        </Link>

        {/* CENTER LINKS */}
        <div className="hidden items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/70 p-1 md:flex dark:border-slate-800 dark:bg-slate-900/80">
          {NAV_ITEMS.map(({ label, path, Icon }) => {
            const active = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400"
                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Icon size={15} />
                {label}
              </Link>
            );
          })}
        </div>

        {/* RIGHT ACTIONS */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-auto cursor-pointer gap-2 rounded-xl px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {user?.name || "User"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Personal workspace
                  </p>
                </div>

                <Avatar className="h-9 w-9 ring-2 ring-slate-200 dark:ring-slate-800">
                  <AvatarFallback className="bg-indigo-600 text-sm font-bold text-white">
                    {userInitial}
                  </AvatarFallback>
                </Avatar>

                <ChevronDown
                  size={15}
                  className="hidden text-slate-400 sm:block"
                />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              className="w-56 rounded-xl border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <DropdownMenuItem
                onClick={() => navigate("/dashboard")}
                className="cursor-pointer gap-2 md:hidden"
              >
                <LayoutDashboard size={15} />
                Dashboard
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => navigate("/meetings")}
                className="cursor-pointer gap-2"
              >
                <History size={15} />
                Meeting History
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => navigate("/profile")}
                className="cursor-pointer gap-2"
              >
                <User size={15} />
                Profile
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={toggleTheme}
                className="cursor-pointer gap-2"
              >
                {isDark ? <Sun size={15} /> : <Moon size={15} />}
                {isDark ? "Light theme" : "Dark theme"}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer gap-2 text-red-600 focus:bg-red-50 focus:text-red-600 dark:text-red-400 dark:focus:bg-red-500/10 dark:focus:text-red-400"
              >
                <LogOut size={15} />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
};

export default AppNavbar;
