import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { ThemeContext } from "./themeContextValue";

const THEME_STORAGE_KEY = "connectmeet_theme";
const VALID_THEMES = new Set(["light", "dark"]);

const getSystemFallbackTheme = () => {
  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
  ) {
    return "dark";
  }

  return "light";
};

const normalizeTheme = (value, fallback = "light") =>
  VALID_THEMES.has(value) ? value : fallback;

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (VALID_THEMES.has(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }

  return getSystemFallbackTheme();
};

const applyThemeToDocument = (theme) => {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  const isDark = theme === "dark";

  root.classList.toggle("dark", isDark);
  root.style.colorScheme = isDark ? "dark" : "light";
};

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(getInitialTheme);

  useLayoutEffect(() => {
    applyThemeToDocument(theme);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme) => {
    setThemeState((prev) => {
      const candidate =
        typeof nextTheme === "function" ? nextTheme(prev) : nextTheme;
      return normalizeTheme(candidate, prev);
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === "dark",
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
