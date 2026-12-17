import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { ToastContext } from "./toastContextValue";

const VARIANT_STYLES = {
  success: {
    container:
      "border-emerald-200 bg-white text-slate-900 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-slate-100",
    icon: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    IconComponent: CheckCircle2,
  },
  error: {
    container:
      "border-red-200 bg-white text-slate-900 dark:border-red-500/30 dark:bg-slate-900 dark:text-slate-100",
    icon: "bg-red-500/10 text-red-600 dark:text-red-400",
    IconComponent: AlertCircle,
  },
  warning: {
    container:
      "border-red-200 bg-white text-slate-900 dark:border-red-500/20 dark:bg-slate-900 dark:text-slate-100",
    icon: "bg-red-500/10 text-red-600 dark:text-red-400",
    IconComponent: AlertCircle,
  },
  info: {
    container:
      "border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100",
    icon: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    IconComponent: Info,
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idCounterRef = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description = "", type = "info", duration = 3500 }) => {
      if (!title && !description) return;

      idCounterRef.current += 1;
      const id = idCounterRef.current;

      setToasts((prev) => [...prev.slice(-3), { id, title, description, type }]);

      if (duration > 0) {
        window.setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-4 z-[300] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-5 sm:top-5"
      >
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.type] || VARIANT_STYLES.info;
          const IconComponent = style.IconComponent;

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-xl shadow-black/10 backdrop-blur-md transition-all ${style.container}`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.icon}`}
              >
                <IconComponent size={16} />
              </div>

              <div className="min-w-0 flex-1">
                {toast.title && (
                  <p className="text-sm font-semibold leading-5">
                    {toast.title}
                  </p>
                )}
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-4 text-slate-500 dark:text-slate-400">
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
