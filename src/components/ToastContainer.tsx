import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { ToastMessage } from "../types";

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => {
        const style =
          toast.type === "error"
            ? {
                border: "border-red-800/80",
                iconClass: "text-red-400",
                Icon: AlertCircle,
              }
            : toast.type === "success"
              ? {
                  border: "border-emerald-800/80",
                  iconClass: "text-emerald-400",
                  Icon: CheckCircle2,
                }
              : {
                  border: "border-slate-700",
                  iconClass: "text-slate-300",
                  Icon: Info,
                };

        const ToastIcon = style.Icon;

        return (
          <div
            key={toast.id}
            role="status"
            className={`bg-[#111827] border ${style.border} rounded-xl p-3.5 shadow-2xl flex items-start gap-3`}
          >
            <ToastIcon className={`w-4 h-4 mt-0.5 shrink-0 ${style.iconClass}`} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-slate-100">{toast.title}</div>
              {toast.description && (
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                  {toast.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-500 hover:text-slate-200 transition-colors p-0.5 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
