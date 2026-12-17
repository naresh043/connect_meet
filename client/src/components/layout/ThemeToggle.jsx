import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/themeContextValue";

export const ThemeToggle = ({ className = "" }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={`
        inline-flex h-9 w-9 cursor-pointer items-center justify-center
        rounded-xl border border-slate-200 bg-white text-slate-600
        transition-colors hover:bg-slate-100 hover:text-slate-900
        focus:outline-none focus:ring-2 focus:ring-indigo-500/30
        dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300
        dark:hover:bg-slate-800 dark:hover:text-white
        ${className}
      `}
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
};

export default ThemeToggle;
